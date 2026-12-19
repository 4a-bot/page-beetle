// Offline reverse diffusion with the exact float32 coefficients of the Python checkpoint.
(function (scope) {
  'use strict';
  const width = 32, size = width * width, steps = 40, rank = 32;
  function readWeights(packet) {
    if (packet.format !== 1 || packet.width !== width || packet.steps !== steps ||
        packet.rank !== rank || packet.classes !== 3) throw new Error('模型規格不符。');
    const raw = atob(packet.f32le);
    const speciesLength = size + rank * size + (steps + 1) * (rank + 1);
    if (raw.length !== 3 * speciesLength * 4) throw new Error('模型權重長度不符。');
    const bytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const values = new Float32Array(bytes.length / 4);
    for (let i = 0; i < values.length; i++) values[i] = view.getFloat32(i * 4, true);
    return Array.from({length:3}, (_, species) => {
      const begin = species * speciesLength, axes = begin + size, gains = axes + rank * size;
      return {mean:values.subarray(begin, axes), basis:values.subarray(axes, gains),
        gains:values.subarray(gains, begin + speciesLength)};
    });
  }

  // Mulberry32 + Box–Muller. The Python reference implements this same stream.
  function normalStream(seed) {
    if (!Number.isInteger(seed) || seed<0 || seed>0xffffffff) throw new RangeError('種子必須為無號 32 位元整數。');
    let state = seed >>> 0;
    function uniform() {
      let z = state = (state + 0x6D2B79F5) >>> 0;
      z = Math.imul(z ^ z >>> 15, z | 1);
      z ^= z + Math.imul(z ^ z >>> 7, z | 61);
      return (((z ^ z >>> 14) >>> 0) + .5) / 4294967296;
    }
    return function fill(out) {
      for (let i = 0; i < out.length; i += 2) {
        const radius = Math.sqrt(-2 * Math.log(uniform()));
        const angle = 2 * Math.PI * uniform();
        out[i] = radius * Math.cos(angle);
        out[i + 1] = radius * Math.sin(angle);
      }
      return out;
    };
  }

  const beta = new Float64Array(steps + 1), abar = new Float64Array(steps + 1);
  function cosine(t) {return Math.cos((t/steps+.008)/1.008*Math.PI/2)**2;}
  abar[0] = 1;
  for (let t = 1; t <= steps; t++) {
    beta[t] = Math.min(.99, Math.max(1e-6, 1-cosine(t)/cosine(t-1)));
    abar[t] = abar[t-1]*(1-beta[t]);
  }

  function descend(x, model, step, sharedNoise, delta, estimate) {
    const a=abar[step], previous=abar[step-1], b=beta[step];
    const root=Math.sqrt(a), sigma=Math.sqrt(1-a), row=step*(rank+1);
    const residualGain=model.gains[row+rank];
    for (let i=0; i<size; i++) {
      delta[i]=x[i]-root*model.mean[i];
      estimate[i]=residualGain*delta[i];
    }
    for (let j=0; j<rank; j++) {
      const start=j*size;
      let coordinate=0;
      for (let i=0; i<size; i++) coordinate+=delta[i]*model.basis[start+i];
      const correction=coordinate*(model.gains[row+j]-residualGain);
      for (let i=0; i<size; i++) estimate[i]+=correction*model.basis[start+i];
    }
    const fromClean=Math.sqrt(previous)*b/(1-a);
    const fromNoisy=Math.sqrt(1-b)*(1-previous)/(1-a);
    const perturb=step===1?0:Math.sqrt(b*(1-previous)/(1-a));
    for (let i=0; i<size; i++) {
      const clean=Math.min(1,Math.max(-1,(x[i]-sigma*estimate[i])/root));
      x[i]=fromClean*clean+fromNoisy*x[i]+perturb*sharedNoise[i];
    }
  }

  // One Gaussian vector is shared across all three species at every timestep.
  function* infer(models, seed) {
    const fill=normalStream(seed);
    const shared=fill(new Float64Array(size));
    const states=models.map(()=>Float64Array.from(shared));
    const frames=models.map(()=>Array(steps+1));
    const delta=new Float64Array(size), estimate=new Float64Array(size);
    for (let t=steps; t>=0; t--) {
      for (let k=0; k<models.length; k++) frames[k][t]=Float32Array.from(states[k]);
      if (t===0) return frames;
      if (t>1) fill(shared);
      for (let k=0; k<models.length; k++) descend(states[k],models[k],t,shared,delta,estimate);
      yield steps-t+1;
    }
  }
  scope.FolioStamp={readWeights,infer,steps,width};
})(globalThis);

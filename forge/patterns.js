(function(root){
  'use strict';
  const map=(title,a,b,nest,bead)=>({title,pages:[a.join(''),b.join('')],nest,bead});
  const vein=map('青苔郵路',['......','..#=..','###...','#.....','#.....'],['......','...=..','...##.','....#.','......'],24,22);
  const thin=map('薄翼渡口',['......','......','......','####=.','#=....'],['......','......','......','....=.','.=~##.'],24,27);
  const gate=map('落潮迴廊',['......','..=...','##+...','#!....','#.....'],['......','..=#..','..!-#.','....#.','....#.'],24,28);
  const repair=map('缺一筆的郵路',['......','..#=..','##....','#.....','#.....'],['......','...=..','...##.','....#.','......'],24,22);
  const tideAtlas=map('苔海書航',['....=#','...##-','...#.!','#=~###','#.~.#+'],['####=#','.~+.#.','###.-.','#=#+..','..#...'],24,5);
  const all={tideAtlas,vein,thin,gate,repair};
  if(typeof module!=='undefined'&&module.exports)module.exports=all;else root.ForgePatterns=all;
})(typeof globalThis!=='undefined'?globalThis:this);

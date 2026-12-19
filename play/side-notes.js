/* Optional detours. A note is saved only when the beetle returns home on that run. */
(function (host) {
  'use strict';
  const notes=[
    {page:0,node:'tip',bead:false,title:'葉尖的裁口',line:'山谷原稿把葉尖剪得很薄。燈光從裁口露出一線，甲蟲在紙背留下了第一筆。'},
    {page:1,node:'tip',bead:true,title:'露色印記',line:'藍珠跟著蟲翅抵達左葉尖。紙面向下一沉，葉背的灰影終於和原稿錯開。'},
    {page:1,node:'tip',bead:false,title:'未落墨的線',line:'林下描圖的葉尖留白尚乾，空身走過，只壓出一個很輕的足印。'},
    {page:0,node:'tip',bead:true,title:'壓進潮紋的折角',line:'潮岸原稿的羽尖向內捲起。墨珠經過，兩層紙邊第一次在同一道影子裡相遇。'},
    {page:1,node:'tip',bead:true,title:'石縫裡的副本',line:'石隙描圖多出一個小紙角。蟲翅上的藍點挨著它，看來像另一枚細小的印章。'},
    {page:0,node:'upper',bead:true,title:'高處的潮線',line:'返程時從上斷口向下看，一條墨線向石隙伸去，另一條回到潮岸。'},
    {page:1,node:'leaf',bead:false,title:'夜紙的接縫',line:'月圃描圖在左葉柄留著紙縫。空身甲蟲停下時，兩側的折影仍朝向不同方向。'},
    {page:0,node:'lower',bead:true,title:'下斷口的星屑',line:'暮野原稿的下斷口藏著一小片星色。藍珠靠近，紙背的那一點才從暗處顯出。'},
    {page:0,node:'lower',bead:false,title:'未帶走的月光',line:'這一筆須趁取珠前留下。沿下斷口描過，微亮的紙邊才肯出現在最後一頁。'}
  ];
  const reached=(note,state)=>!!note&&note.page===state.page&&note.node===state.node&&note.bead===state.bead;
  const api={notes,reached};
  host.FolioSideNotes=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);

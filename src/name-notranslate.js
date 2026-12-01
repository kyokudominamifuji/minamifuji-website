// 英語ページの名前「Kyokudo Minamifuji / Minamifuji」を、ブラウザの自動翻訳（Chrome・Google翻訳など）で
// 訳させないための小さなスクリプト。英語ページを日本語に自動翻訳すると「南富士」「南藤」などと誤訳されるため
// （正しくは「南不二」）。名前の部分だけを <span translate="no" class="notranslate"> で包み、ローマ字のまま残す。
//
// 英語ページは読み込み時にJSで data-en の英語を入れ直す（seo-worker.js）ので、その後（DOMContentLoaded）に包む。
// 見た目は変わらない。日本語ページには入れない。
export const NAME_NOTRANSLATE_SCRIPT = `<script id="name-notranslate">
(function(){
  var NAME=/\\b(?:Kyokudo\\s+)?Minamifuji\\b/gi;
  var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,INPUT:1,OPTION:1,TITLE:1};
  function wrap(){
    if(!document.body)return;
    var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
      var p=n.parentNode;
      if(!p||SKIP[p.nodeName]||(p.closest&&p.closest('[translate="no"],.notranslate')))return NodeFilter.FILTER_REJECT;
      NAME.lastIndex=0;
      return NAME.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
    }});
    var nodes=[],n;
    while((n=walker.nextNode()))nodes.push(n);
    nodes.forEach(function(node){
      var text=node.nodeValue,frag=document.createDocumentFragment(),last=0,m;
      NAME.lastIndex=0;
      while((m=NAME.exec(text))){
        if(m.index>last)frag.appendChild(document.createTextNode(text.slice(last,m.index)));
        var s=document.createElement('span');
        s.setAttribute('translate','no');
        s.className='notranslate';
        s.textContent=m[0];
        frag.appendChild(s);
        last=m.index+m[0].length;
      }
      if(last<text.length)frag.appendChild(document.createTextNode(text.slice(last)));
      // ボタンなど flex / grid の中では、文字の切れ目ごとに別の箱になり「About Minamifuji」の空白が消えるので、
      // 1つの span にまとめてから入れる。
      var parent=node.parentNode,d=getComputedStyle(parent).display;
      if(/flex|grid/.test(d)&&frag.childNodes.length>1){var box=document.createElement('span');box.appendChild(frag);frag=box;}
      parent.replaceChild(frag,node);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wrap);
  else wrap();
})();
</script>`;

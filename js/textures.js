// js/textures.js
(function(){
  var T=THREE, srgb=T.SRGBColorSpace, rep=T.RepeatWrapping;
  function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function aniso(){return (window.CG&&CG.maxAnisotropy)?CG.maxAnisotropy:16;}
  function tex(c,s){var t=new T.CanvasTexture(c);if(s!==false)t.colorSpace=srgb;t.wrapS=t.wrapT=rep;t.anisotropy=aniso();t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;return t;}
  function speckle(ctx,w,h,n,a){for(var i=0;i<n;i++){var v=Math.random()>.5?255:0;
    ctx.fillStyle='rgba('+v+','+v+','+v+','+a+')';ctx.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);}}
  function grime(ctx,w,h,n,a){for(var i=0;i<n;i++){var r=2+Math.random()*6;
    ctx.fillStyle='rgba(0,0,0,'+(Math.random()*a)+')';ctx.beginPath();
    ctx.arc(Math.random()*w,Math.random()*h,r,0,6.283);ctx.fill();}}

  window.CG=window.CG||{};
  (function(){
    var ua=navigator.userAgent||'';
    var coarse=false;
    try{coarse=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;}catch(e){}
    var touchSmall=(navigator.maxTouchPoints||0)>0&&Math.min(screen.width||9999,screen.height||9999)<=1024;
    var m=/Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua)||(/Macintosh/i.test(ua)&&(navigator.maxTouchPoints||0)>1)||(coarse&&touchSmall);
    try{var q=new URLSearchParams(location.search).get('mobile');if(q==='1')m=true;else if(q==='0')m=false;}catch(e){}
    CG.isMobile=m;
  })();
  var _glowCache=null,_moteCache=null;
  CG.textures={
    makeStone:function(){
      var c=cv(512,512),x=c.getContext('2d');
      var bw=128,bh=64,mortar='#5a5956';
      x.fillStyle=mortar;x.fillRect(0,0,512,512);
      for(var r=0;r*bh<512;r++){var ox=(r%2)*(bw/2);
        for(var col=-1;col*bw<512+bw;col++){var px=col*bw+ox,py=r*bh;
          var l=52+Math.random()*10,s=2+Math.random()*4;
          var warm=Math.random()>.85;
          var h=warm?30+Math.random()*10:35+Math.random()*15;
          x.fillStyle='hsl('+h+','+s+'%,'+l+'%)';
          x.fillRect(px+1,py+1,bw-2,bh-2);
          x.fillStyle='rgba(0,0,0,'+(Math.random()*.08)+')';
          x.fillRect(px+1,py+1,bw-2,bh-2);
          if(Math.random()>.7){x.fillStyle='rgba(0,0,0,'+(Math.random()*.06)+')';
            x.fillRect(px+1,py+bh-8,bw-2,7);}
        }}
      grime(x,512,512,60,.06);
      speckle(x,512,512,4000,.03);
      return tex(c);
    },
    makeStoneBump:function(){
      var c=cv(512,512),x=c.getContext('2d');
      var bw=128,bh=64;
      x.fillStyle='#333';x.fillRect(0,0,512,512);
      for(var r=0;r*bh<512;r++){var ox=(r%2)*(bw/2);
        for(var col=-1;col*bw<512+bw;col++){var px=col*bw+ox,py=r*bh;
          var v=180+Math.random()*30|0;
          x.fillStyle='rgb('+v+','+v+','+v+')';
          x.fillRect(px+1,py+1,bw-2,bh-2);
          x.fillStyle='rgba(0,0,0,'+(Math.random()*.08)+')';
          x.fillRect(px+1,py+1,bw-2,bh-2);
        }}
      speckle(x,512,512,2500,.03);
      return tex(c,false);
    },
    makeFloor:function(){
      var c=cv(512,512),x=c.getContext('2d');
      x.fillStyle='#4a4946';x.fillRect(0,0,512,512);
      var sz=128;
      for(var r=0;r<4;r++)for(var cl=0;cl<4;cl++){
        var px=cl*sz,py=r*sz;
        var l=42+Math.random()*8,s=2+Math.random()*3;
        x.fillStyle='hsl('+(30+Math.random()*15)+','+s+'%,'+l+'%)';
        x.fillRect(px+2,py+2,sz-4,sz-4);
        x.fillStyle='rgba(0,0,0,'+(Math.random()*.07)+')';
        x.fillRect(px+2,py+2,sz-4,sz-4);
        if(Math.random()>.6){x.fillStyle='rgba(0,0,0,'+(Math.random()*.05)+')';
          x.fillRect(px+2,py+sz-10,sz-4,8);}
      }
      grime(x,512,512,40,.05);
      speckle(x,512,512,3000,.03);
      return tex(c);
    },
    makeWood:function(){
      var c=cv(256,512),x=c.getContext('2d');
      x.fillStyle='#8b6914';x.fillRect(0,0,256,512);
      for(var p=0;p<4;p++){var px=p*64;
        x.fillStyle='hsl('+(30+Math.random()*10)+','+(50+Math.random()*15)+'%,'+(28+Math.random()*10)+'%)';
        x.fillRect(px+1,0,62,512);
        for(var g=0;g<30;g++){var gy=Math.random()*512;
          x.strokeStyle='rgba(0,0,0,'+(Math.random()*.12)+')';x.lineWidth=1;
          x.beginPath();x.moveTo(px+2,gy);x.lineTo(px+62,gy+Math.random()*6-3);x.stroke();}
        x.fillStyle='rgba(0,0,0,.15)';x.fillRect(px,0,1,512);
      }
      return tex(c);
    },
    makeLabel:function(text){
      var c=cv(512,128),x=c.getContext('2d');
      x.fillStyle='#161513';x.fillRect(0,0,512,128);
      x.strokeStyle='#d4b258';x.lineWidth=4;x.strokeRect(6,6,500,116);
      x.strokeStyle='#8e6e2c';x.lineWidth=1.5;x.strokeRect(12,12,488,104);
      var fs=42;
      x.font='600 '+fs+'px Georgia,serif';
      while(x.measureText(text).width>460&&fs>15){fs-=2;x.font='600 '+fs+'px Georgia,serif';}
      x.fillStyle='#ecd082';x.textAlign='center';x.textBaseline='middle';
      x.fillText(text,256,64);
      var t=new T.CanvasTexture(c);t.colorSpace=srgb;t.anisotropy=8;return t;
    },
    makeGatewayPlaque:function(title,subtitle,comingSoon){
      var c=cv(1024,256),x=c.getContext('2d');
      // Deep obsidian museum stone backing for maximum contrast down the nave
      var bg=x.createLinearGradient(0,0,0,256);
      bg.addColorStop(0,comingSoon?'#181b21':'#141216');
      bg.addColorStop(0.5,comingSoon?'#0f1116':'#09080b');
      bg.addColorStop(1,comingSoon?'#181b21':'#141216');
      x.fillStyle=bg;x.fillRect(0,0,1024,256);
      if(!comingSoon){
        var sheen=x.createRadialGradient(512,30,10,512,90,460);
        sheen.addColorStop(0,'rgba(255,228,158,0.14)');
        sheen.addColorStop(1,'rgba(0,0,0,0)');
        x.fillStyle=sheen;x.fillRect(0,0,1024,256);
      }
      // Bright double burnished-gold museum border with corner studs
      x.strokeStyle=comingSoon?'#8a929e':'#f5d57a';x.lineWidth=10;x.strokeRect(9,9,1006,238);
      x.strokeStyle=comingSoon?'#555c68':'#c89c3c';x.lineWidth=3;x.strokeRect(23,23,978,210);
      var corners=[[36,36],[988,36],[36,220],[988,220]];
      x.fillStyle=comingSoon?'#98a0ac':'#ffe599';
      for(var i=0;i<corners.length;i++){x.beginPath();x.arc(corners[i][0],corners[i][1],6,0,6.283);x.fill();}
      // Large, bold, bright-ivory/champagne-gold serif title
      var up=(title||'').toUpperCase();
      var fs=82;
      x.font='700 '+fs+'px Georgia,serif';
      while(x.measureText(up).width>920&&fs>34){fs-=2;x.font='700 '+fs+'px Georgia,serif';}
      x.textAlign='center';x.textBaseline='middle';
      x.fillStyle='rgba(0,0,0,0.92)';
      x.fillText(up,515,subtitle?98:132);
      x.fillStyle=comingSoon?'#d2d8e2':'#fff6db';
      x.fillText(up,512,subtitle?94:128);
      if(subtitle){
        // Clean high-contrast artwork count badge
        x.font='600 36px Georgia,serif';
        var sw=Math.min(460,Math.max(250,x.measureText(subtitle).width+64));
        var bx=512-sw/2,by=156,bh=54,br=27;
        x.fillStyle=comingSoon?'rgba(32,36,44,0.92)':'rgba(34,26,12,0.95)';
        x.beginPath();
        x.moveTo(bx+br,by);x.lineTo(bx+sw-br,by);x.quadraticCurveTo(bx+sw,by,bx+sw,by+br);
        x.lineTo(bx+sw,by+bh-br);x.quadraticCurveTo(bx+sw,by+bh,bx+sw-br,by+bh);
        x.lineTo(bx+br,by+bh);x.quadraticCurveTo(bx,by+bh,bx,by+bh-br);
        x.lineTo(bx,by+br);x.quadraticCurveTo(bx,by,bx+br,by);
        x.closePath();x.fill();
        x.strokeStyle=comingSoon?'rgba(160,168,180,0.65)':'rgba(245,213,122,0.85)';
        x.lineWidth=2.5;x.stroke();
        x.fillStyle=comingSoon?'#c8d0dc':'#f8e2a2';
        x.fillText(subtitle,512,by+bh/2+2);
      }
      var t=new T.CanvasTexture(c);t.colorSpace=srgb;t.anisotropy=aniso();
      t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
      return t;
    },
    makePaintingPlaque:function(title){
      var mob=!!CG.isMobile;
      var pw=mob?320:640, ph=mob?56:112, sc=mob?0.5:1;
      var c=cv(pw,ph),x=c.getContext('2d');
      x.scale(sc,sc);
      x.fillStyle='#100e0c';x.fillRect(0,0,640,112);
      x.strokeStyle='#e2bd5e';x.lineWidth=4;x.strokeRect(5,5,630,102);
      x.strokeStyle='#8c6c28';x.lineWidth=1.5;x.strokeRect(11,11,618,90);
      var fs=31;
      x.font='600 '+fs+'px Georgia,serif';
      while(x.measureText(title).width>580&&fs>16){fs-=1;x.font='600 '+fs+'px Georgia,serif';}
      x.fillStyle='#fff1c9';x.textAlign='center';x.textBaseline='middle';
      x.fillText(title,320,57);
      var t=new T.CanvasTexture(c);t.colorSpace=srgb;t.anisotropy=mob?2:aniso();
      t.minFilter=mob?T.LinearFilter:T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=!mob;
      return t;
    },
    makeGlow:function(){
      if(_glowCache)return _glowCache;
      var c=cv(128,128),x=c.getContext('2d');
      var g=x.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.3)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.fillRect(0,0,128,128);
      _glowCache=tex(c);
      return _glowCache;
    },
    makeMote:function(){
      if(_moteCache)return _moteCache;
      var c=cv(32,32),x=c.getContext('2d');
      var g=x.createRadialGradient(16,16,0,16,16,16);
      g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.fillRect(0,0,32,32);
      _moteCache=tex(c);
      return _moteCache;
    }
  };
})();

// js/textures.js
(function(){
  var T=THREE, srgb=T.SRGBColorSpace, rep=T.RepeatWrapping;
  function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function tex(c,s){var t=new T.CanvasTexture(c);if(s!==false)t.colorSpace=srgb;t.wrapS=t.wrapT=rep;t.anisotropy=8;return t;}
  function speckle(ctx,w,h,n,a){for(var i=0;i<n;i++){var v=Math.random()>.5?255:0;
    ctx.fillStyle='rgba('+v+','+v+','+v+','+a+')';ctx.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);}}
  function grime(ctx,w,h,n,a){for(var i=0;i<n;i++){var r=2+Math.random()*6;
    ctx.fillStyle='rgba(0,0,0,'+(Math.random()*a)+')';ctx.beginPath();
    ctx.arc(Math.random()*w,Math.random()*h,r,0,6.283);ctx.fill();}}

  window.CG=window.CG||{};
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
      var bg=x.createLinearGradient(0,0,0,256);
      bg.addColorStop(0,comingSoon?'#1c1f24':'#1a1815');
      bg.addColorStop(0.5,comingSoon?'#14161a':'#12100e');
      bg.addColorStop(1,comingSoon?'#1c1f24':'#1b1814');
      x.fillStyle=bg;x.fillRect(0,0,1024,256);
      // Carved stone/brass double border with corner rivets
      x.strokeStyle=comingSoon?'#7a808a':'#d9b454';x.lineWidth=8;x.strokeRect(10,10,1004,236);
      x.strokeStyle=comingSoon?'#4e545e':'#8a6c28';x.lineWidth=2.5;x.strokeRect(22,22,980,212);
      var corners=[[34,34],[990,34],[34,222],[990,222]];
      x.fillStyle=comingSoon?'#7a808a':'#e3c064';
      for(var i=0;i<corners.length;i++){x.beginPath();x.arc(corners[i][0],corners[i][1],5,0,6.283);x.fill();}
      // Uppercase carved title
      var up=(title||'').toUpperCase();
      var fs=68;
      x.font='700 '+fs+'px Georgia,serif';
      while(x.measureText(up).width>910&&fs>28){fs-=2;x.font='700 '+fs+'px Georgia,serif';}
      x.textAlign='center';x.textBaseline='middle';
      x.fillStyle='rgba(0,0,0,0.75)';
      x.fillText(up,514,subtitle?104:132);
      x.fillStyle=comingSoon?'#b8bec8':'#f4d888';
      x.fillText(up,512,subtitle?101:129);
      if(subtitle){
        // Thin ornamental divider
        x.strokeStyle=comingSoon?'rgba(140,148,160,0.45)':'rgba(218,180,86,0.55)';
        x.lineWidth=2;
        x.beginPath();x.moveTo(310,152);x.lineTo(714,152);x.stroke();
        x.font='500 32px Georgia,serif';
        x.fillStyle=comingSoon?'#9aa2ae':'#ddd0b2';
        x.fillText(subtitle,512,190);
      }
      var t=new T.CanvasTexture(c);t.colorSpace=srgb;t.anisotropy=8;return t;
    },
    makePaintingPlaque:function(title){
      var c=cv(640,112),x=c.getContext('2d');
      x.fillStyle='#15120f';x.fillRect(0,0,640,112);
      x.strokeStyle='#cba54a';x.lineWidth=4;x.strokeRect(5,5,630,102);
      x.strokeStyle='#7a5e22';x.lineWidth=1.5;x.strokeRect(11,11,618,90);
      var fs=30;
      x.font='600 '+fs+'px Georgia,serif';
      while(x.measureText(title).width>580&&fs>16){fs-=1;x.font='600 '+fs+'px Georgia,serif';}
      x.fillStyle='#f0d68a';x.textAlign='center';x.textBaseline='middle';
      x.fillText(title,320,57);
      var t=new T.CanvasTexture(c);t.colorSpace=srgb;t.anisotropy=8;return t;
    },
    makeGlow:function(){
      var c=cv(128,128),x=c.getContext('2d');
      var g=x.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.3)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.fillRect(0,0,128,128);
      return tex(c);
    },
    makeMote:function(){
      var c=cv(32,32),x=c.getContext('2d');
      var g=x.createRadialGradient(16,16,0,16,16,16);
      g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.fillRect(0,0,32,32);
      return tex(c);
    }
  };
})();

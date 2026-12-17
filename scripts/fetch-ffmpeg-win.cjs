// Downloads the pinned LGPL Windows FFmpeg build (BtbN/FFmpeg-Builds, release branch 8.1), verifies its SHA-256,
// and extracts ffmpeg.exe, ffprobe.exe and the license into electron/bin-win (not committed: the files are large).
// Usage: node scripts/fetch-ffmpeg-win.cjs   (uses `unzip`, or `tar` where unzip is missing). The Windows build bundles electron/bin-win as bin.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const TAG='autobuild-2026-12-04-12-45',NAME='ffmpeg-n8.1.4-3-gdda796fddf-win64-lgpl-8.1';
const URL=`https://github.com/BtbN/FFmpeg-Builds/releases/download/${TAG}/${NAME}.zip`;
const SHA256='c4b0c8d8e1b90861be009c3596c9b6f14299ba4cf99c643e3198e5def5d4c1bb';
const out=path.join(__dirname,'..','electron','bin-win'),cache=path.join(__dirname,'..','.cache');
(async()=>{
 fs.mkdirSync(cache,{recursive:true});const zip=path.join(cache,NAME+'.zip');
 if(!fs.existsSync(zip)){console.log('Downloading',URL);const r=await fetch(URL);if(!r.ok)throw new Error('Download failed: '+r.status+' (BtbN autobuilds expire; update TAG/NAME/SHA256 to a current lgpl 8.x build)');fs.writeFileSync(zip,Buffer.from(await r.arrayBuffer()));}
 const sum=crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex');
 if(sum!==SHA256){fs.rmSync(zip);throw new Error('SHA-256 mismatch: '+sum);}
 const tmp=fs.mkdtempSync(path.join(cache,'x-'));const want=[`${NAME}/bin/ffmpeg.exe`,`${NAME}/bin/ffprobe.exe`,`${NAME}/LICENSE.txt`];try{execFileSync('unzip',['-q','-o',zip,...want,'-d',tmp]);}catch(e){if(e.code!=='ENOENT')throw e;/* no unzip (Windows runners): bsdtar reads zip */execFileSync('tar',['-xf',zip,'-C',tmp,...want]);}
 fs.mkdirSync(out,{recursive:true});
 for(const f of ['ffmpeg.exe','ffprobe.exe'])fs.copyFileSync(path.join(tmp,NAME,'bin',f),path.join(out,f));
 fs.copyFileSync(path.join(tmp,NAME,'LICENSE.txt'),path.join(out,'LICENSE.txt'));
 fs.writeFileSync(path.join(out,'BUILD.txt'),`FFmpeg Windows x64, LGPL build from BtbN/FFmpeg-Builds\nRelease: ${TAG}\nArchive: ${NAME}.zip\nArchive SHA-256: ${SHA256}\nffmpeg.exe SHA-256: ${crypto.createHash('sha256').update(fs.readFileSync(path.join(out,'ffmpeg.exe'))).digest('hex')}\nLicense: LGPL-2.1-or-later (see LICENSE.txt)\nSource: https://github.com/BtbN/FFmpeg-Builds , https://ffmpeg.org\n`);
 fs.rmSync(tmp,{recursive:true,force:true});console.log('Ready:',fs.readdirSync(out).join(', '));
})().catch(e=>{console.error(e.message);process.exit(1);});

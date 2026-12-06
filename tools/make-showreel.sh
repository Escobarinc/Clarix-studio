#!/bin/bash
set -e
cd "$(dirname "$0")"; rm -f c[0-9]*.mp4
W="$1"; R="$HOME/Documents/CLARIX ZALOHA WEB DLAZDICE/RUKA"; S=../shots
ENC="-an -c:v libx264 -crf 18 -preset fast -pix_fmt yuv420p -r 30"
vid(){ ffmpeg -v error -y -ss $2 -t $3 -i "$1" -vf "fps=30,scale=1280:720" $ENC $4; }
box(){ local n=$(python3 -c "print(int($2*30))"); ffmpeg -v error -y -i "$1" -vf "scale=-1:1300,pad=2560:1440:(ow-iw)/2:(oh-ih)/2:0x05060b,zoompan=z='1.02+$3*on':d=$n:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1280x720:fps=30" $ENC $4; }
still(){ local n=$(python3 -c "print(int($2*30))"); ffmpeg -v error -y -i "$1" -vf "scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,zoompan=z='1+$3*on':d=$n:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1280x720:fps=30" $ENC $4; }
scroll(){ ffmpeg -v error -y -loop 1 -t $4 -i "$1" -vf "fps=30,crop=1280:720:0:'$2+($3-$2)*(1-cos(PI*t/$4))/2'" $ENC $5; }
vid "$R/gemini_generated_video_37dfb69d.mp4" 3.3 2.2 c01.mp4
still $S/home.png 2.0 0.0012 c02.mp4
box "$W/img/europe-holding-tmava.webp" 1.1 0.002 c03.mp4
scroll $S/pripadove-studie.png 0 2500 3.4 c04.mp4
box "$W/img/adwaste-ai-tmava.webp" 0.7 0.003 c05.mp4
box "$W/img/lead-hunters-tmava.webp" 0.7 0.003 c06.mp4
box "$W/img/advokato-tmava.webp" 0.7 0.003 c07.mp4
box "$W/img/creator-ai-studio-tmava.webp" 0.7 0.003 c08.mp4
scroll $S/business-growth.png 0 2300 3.0 c09.mp4
ffmpeg -v error -y -i $S/crm.png -vf "scale=-1:1300,pad=2560:1440:(ow-iw)/2:(oh-ih)/2:black,zoompan=z='1.05+0.0015*on':d=60:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1280x720:fps=30" $ENC c10.mp4
scroll $S/sluzby.png 200 2300 2.8 c11.mp4
scroll $S/lead-generation.png 900 2700 2.6 c11b.mp4
vid "$R/gemini_generated_video_876c11aa.mp4" 0.4 3.6 c12.mp4
ffmpeg -v error -y -loop 1 -t 1.5 -i "$W/img/clarix-logo-svetle.png" -vf "fps=30,scale=520:-1,pad=1280:720:(ow-iw)/2:(oh-ih)/2:black,fade=in:0:10" $ENC c13.mp4
ls c[0-9]*.mp4 | sort | sed "s/^/file '/;s/$/'/" > list.txt
ffmpeg -v error -y -f concat -safe 0 -i list.txt -an -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart "$W/video/showreel.mp4"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$W/video/showreel.mp4"
ffmpeg -v error -y -i "$W/video/showreel.mp4" -vf "fps=1/1.6,scale=256:-1,tile=8x2" -frames:v 1 sheet.jpg
ffmpeg -v error -y -ss 2.8 -i "$W/video/showreel.mp4" -frames:v 1 -q:v 4 "$W/video/showreel.jpg"
echo done

#!/bin/bash
# Godot 4.8 --write-movie comparison.avi --fixed-fps 30 -- --comparison
# Keep the synchronized laps at normal speed and the fight at the game scale.
set -eu
font=${FONT:-/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf}
ffmpeg -v error -y -i "${1:-comparison.avi}" -filter_complex "
[0:v]split=3[v][i][battle];
[v]trim=start_frame=8:end_frame=116,setpts=PTS-STARTPTS,crop=560:630:360:72,scale=640:720,setsar=1,format=yuv420p[left];
[i]trim=start_frame=116:end_frame=224,setpts=PTS-STARTPTS,crop=560:630:360:72,scale=640:720,setsar=1,format=yuv420p[right];
[left][right]hstack,drawbox=x=638:y=0:w=4:h=720:color=0x291822:t=fill,
drawtext=fontfile=$font:text='3D   ·   R6':fontcolor=0xffdfa0:fontsize=27:x=320-tw/2:y=44:box=1:boxborderw=12:boxcolor=0x231621@0.91,
drawtext=fontfile=$font:text='Рисунок   ·   H1':fontcolor=0xffdfa0:fontsize=27:x=960-tw/2:y=44:box=1:boxborderw=12:boxcolor=0x231621@0.91[ab];
[battle]trim=start_frame=224,setpts=PTS-STARTPTS,setsar=1,format=yuv420p[room];
[ab][room]concat=n=2:v=1:a=0[play]" -map '[play]' -an -c:v libx264 -threads 4 -crf 15 -pix_fmt yuv420p -movflags +faststart "${2:-Casemates-Hybrid-H1.mp4}"

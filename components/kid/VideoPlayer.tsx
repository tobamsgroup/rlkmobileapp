import { SCREEN_HEIGHT } from '@/utils/scale';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

type VideoPlayerProps = {
  src: string;
  thumbnail?: any; // e.g. require(...) or { uri: string }
  onVideoEnd?: () => void;
};

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
}) => {

  const player = useVideoPlayer(src, (player) => {
    player.loop = true;
    player.play();
  });

  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });

  return (
    <View  className="relative w-full bg-[#265828]  h-full rounded-[20px] overflow-hidden">


      {/* Video View */}
      {/* {showPlayer && ( */}
      <VideoView
        style={{
          width: '100%',
          height: '100%',
        }}
        player={player}
        className="w-full h-full rounded-[20px]"
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture
      />
      {/* )} */}
    </View>
  );
};

export default VideoPlayer;

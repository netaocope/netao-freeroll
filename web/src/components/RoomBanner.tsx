"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src?: string;
  roomName: string;
};

export default function RoomBanner({ src, roomName }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="card-banner card-banner-fallback" role="img" aria-label={roomName}>
        <span className="card-banner-room-name">{roomName}</span>
      </div>
    );
  }

  return (
    <div className="card-banner">
      <Image
        className="card-banner-image"
        src={src}
        alt={roomName}
        width={900}
        height={340}
        priority={false}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

import Image from "next/image";
import styles from "./photo-carousel.module.css";

const photos = ["trade", "moscow", "construction", "network"];
const basePath = process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo";

export function PhotoCarousel() {
  return (
    <div aria-hidden="true" className={styles.background}>
      {photos.map((name, index) => (
        <Image
          key={name}
          src={`${basePath}/gallery/${name}.webp`}
          alt=""
          fill
          unoptimized
          fetchPriority={index === 0 ? "high" : "low"}
          loading="eager"
          className="object-cover"
        />
      ))}
    </div>
  );
}

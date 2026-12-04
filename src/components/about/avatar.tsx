import Image from "next/image";

/*
  The About avatar. The wrapper clips and carries the border. The head sits
  near (205, 120) in the 434px photo, i.e. high in the frame, so a
  zoomed-out crop that centres it must shift the photo down. With scale s
  about the centre, translate = (1 - s)·(217 - p) ... solved for s = 1.3:
  x +3.6%, y +29%. The strip this uncovers at the top is filled by a
  blurred, enlarged copy of the same (dark, night-time) photo so it blends
  in. Everything is in percentages, so the crop holds at any size.
*/
export function Avatar({ className = "h-24 w-24" }: { className?: string }) {
  return (
    <div
      className={`relative flex-none overflow-hidden rounded-full border border-(--color-line) bg-(--color-surface) ${className}`}
    >
      <Image
        src="/images/pfp.jpeg"
        alt=""
        aria-hidden
        width={434}
        height={434}
        sizes="(min-width: 768px) 224px, 96px"
        className="absolute inset-0 h-full w-full origin-top scale-[2.5] object-cover blur-lg brightness-75"
      />
      <Image
        src="/images/pfp.jpeg"
        alt="Rowan Bithal"
        width={434}
        height={434}
        priority
        sizes="(min-width: 768px) 224px, 96px"
        className="relative h-full w-full translate-x-[3.6%] translate-y-[29%] scale-[1.3] object-cover [mask-image:linear-gradient(to_bottom,transparent,black_18%)]"
      />
    </div>
  );
}

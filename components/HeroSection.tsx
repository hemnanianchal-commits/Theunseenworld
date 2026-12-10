import { ArrowDown, Headphones, X } from 'lucide-react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { MouseEvent, useState } from 'react';
import { HERO_SPHERE_IMAGE } from '../data/worlds';
import { AmbientCanvas } from './AmbientCanvas';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onBeginExploring: () => void;
  isExploring?: boolean;
  audioEnabled?: boolean;
  onEnableAudio?: () => void;
}

export function HeroSection({
  onBeginExploring,
  isExploring = false,
  audioEnabled = false,
  onEnableAudio,
}: HeroSectionProps) {
  const [hintDismissed, setHintDismissed] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 70, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 70, damping: 20 });

  const sphereX = useTransform(springX, [-0.5, 0.5], [-14, 14]);
  const sphereY = useTransform(springY, [-0.5, 0.5], [-14, 14]);
  const ringX = useTransform(springX, [-0.5, 0.5], [10, -10]);
  const ringY = useTransform(springY, [-0.5, 0.5], [10, -10]);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <section
      id="top"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex items-center overflow-hidden bg-gradient-to-b from-[#040B14] via-[#071826] to-[#040B14] px-5 py-7 sm:px-6 sm:py-9 lg:px-10 lg:py-10"
    >
      {/* Atmospheric particle drift */}
      <AmbientCanvas mode="void" density={46} paused={isExploring} />

      {/* Subtle volumetric bioluminescent turquoise, icy blue & soft lavender lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(46,230,214,0.16)_0%,rgba(125,211,252,0.09)_38%,rgba(196,181,253,0.05)_62%,transparent_76%)] blur-3xl lg:left-[68%]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-8">
        {/* Editorial Typography Column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#5EEAD4]">
            What if ordinary things were never ordinary?
          </p>

          <h1 className="mt-3.5 font-serif text-[clamp(2.75rem,5.4vw,4.75rem)] leading-[1.03] font-normal tracking-tight text-[#E6F4F8]">
            THE UNSEEN WORLD
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-[#96B6C7]">
            Explore five hidden miniature worlds inside everyday objects through calm interactive storytelling.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onBeginExploring}
              className="group inline-flex min-h-[48px] items-center gap-3 border border-[#2EE6D6]/55 bg-[#2EE6D6]/10 px-7 py-3.5 text-sm font-medium tracking-wider text-[#E6F4F8] whitespace-nowrap shadow-[0_0_24px_rgba(46,230,214,0.12)] transition-all duration-200 hover:border-[#2EE6D6] hover:bg-[#2EE6D6]/20 hover:shadow-[0_0_32px_rgba(46,230,214,0.22)]"
            >
              <span>Begin Exploring</span>
              <ArrowDown
                className="h-4 w-4 text-[#2EE6D6] transition-transform duration-200 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          {!hintDismissed && (
            <div className="mt-4 inline-flex flex-wrap items-center gap-2.5 border border-[#7DD3FC]/15 bg-[#071522]/85 px-3.5 py-1.5 text-xs text-[#88A9BA]">
              <Headphones className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <span>Headphones recommended</span>
              {onEnableAudio && !audioEnabled && (
                <button
                  type="button"
                  onClick={onEnableAudio}
                  className="inline-flex min-h-[32px] items-center border border-[#2EE6D6]/45 bg-[#2EE6D6]/10 px-2.5 py-1 text-xs font-medium text-[#E6F4F8] transition-colors hover:border-[#2EE6D6] hover:bg-[#2EE6D6]/20"
                >
                  Turn Sound On
                </button>
              )}
              {audioEnabled && (
                <span className="font-mono text-[11px] text-[#5EEAD4]">Sound On</span>
              )}
              <button
                type="button"
                onClick={() => setHintDismissed(true)}
                aria-label="Dismiss headphones hint"
                className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center text-[#88A9BA] transition-colors hover:text-[#E6F4F8]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </motion.div>

        {/* Cinematic Floating Glass Sphere / Raindrop Centerpiece */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex flex-col items-center justify-center lg:col-span-6"
        >
          <div className="relative flex h-[288px] w-[288px] items-center justify-center sm:h-[380px] sm:w-[380px] lg:h-[440px] lg:w-[440px]">
            {/* Outer delicate SVG astronomical / refraction rings */}
            <motion.svg
              style={{ x: ringX, y: ringY }}
              viewBox="0 0 500 500"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <circle
                cx="250"
                cy="250"
                r="238"
                stroke="#7DD3FC"
                strokeOpacity="0.26"
                strokeWidth="0.75"
                strokeDasharray="3 7"
              />
              <circle
                cx="250"
                cy="250"
                r="212"
                stroke="#2EE6D6"
                strokeOpacity="0.24"
                strokeWidth="0.75"
              />
              <path
                d="M78 140 A212 212 0 0 1 390 88"
                stroke="#C4B5FD"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            </motion.svg>

            {/* Mouse-responsive suspended raindrop glass vessel */}
            <motion.div
              style={{ x: sphereX, y: sphereY }}
              className="relative h-[248px] w-[248px] overflow-hidden rounded-full border border-[#BAE6FD]/25 shadow-[0_0_85px_rgba(46,230,214,0.22),0_0_36px_rgba(125,211,252,0.12)] sm:h-[328px] sm:w-[328px] lg:h-[380px] lg:w-[380px]"
            >
              <ResilientImage
                src={HERO_SPHERE_IMAGE}
                alt="A crystal raindrop holding a glowing miniature world inside"
                worldId="raindrop"
                fallbackTitle="The Unseen World"
                priority
                width={1024}
                height={1024}
                sizes="(max-width: 640px) 248px, (max-width: 1024px) 328px, 380px"
                className="h-full w-full object-cover scale-[1.04]"
              />
              {/* Glass specular highlight and vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_26%,rgba(224,242,254,0.24)_0%,transparent_36%,rgba(4,11,20,0.48)_88%)]"
              />
            </motion.div>
          </div>

          {/* Quiet caption beneath the vessel */}
          <p className="pointer-events-none mt-2 whitespace-nowrap text-center font-mono text-[11px] tracking-[0.2em] uppercase text-[#88A9BA]/90">
            One Drop of Rain · Look Closer
          </p>
        </motion.div>
      </div>
    </section>
  );
}

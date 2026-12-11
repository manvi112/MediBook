"use client";;
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { mountBackground } from "@/lib/background-runtime";

/** The mask for each `fade`: the value names the edge that fades. */
const FADE = {
  bottom: "[mask-image:linear-gradient(to_bottom,black_45%,transparent)]",
  left: "[mask-image:linear-gradient(to_left,black_45%,transparent)]",
  none: "",
  radial: "[mask-image:radial-gradient(farthest-side,black_45%,transparent)]",
  right: "[mask-image:linear-gradient(to_right,black_45%,transparent)]",
  top: "[mask-image:linear-gradient(to_top,black_45%,transparent)]"
};

/**
 * A GLSL fragment shader on WebGL2, behind its children: the container
 * every shader background renders in, and the place to write your own. The
 * scene is transparent and reads the surface behind it, so it glows on a
 * dark page and tints a light one. It runs only while it's on screen and
 * the tab is visible, draws one still frame with reduced motion, and takes
 * any CSS colour, read again when the theme changes. Until the first
 * frame, and in a browser without WebGL2, the box shows `fallback`.
 * `data-state` is `loading`, `live`, `still` or `unsupported`.
 */
export const BackgroundCanvas = (props) => {
  const {
    atlas,
    colors,
    fade = "none",
    fallback,
    grain = 0,
    interactive = true,
    opacity,
    palettes,
    paused = false,
    quality = 1,
    scene,
    simulation,
    speed = 1,
    still = 0,
    time,
    uniforms,
    className,
    children,
    ...rest
  } = props;
  const rootRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!(root && canvas)) {
      return;
    }
    // Calling it again with new props updates the running scene.
    const background = mountBackground(root, canvas, {
      atlas,
      colors,
      grain,
      interactive,
      palettes,
      paused,
      quality,
      scene,
      simulation,
      speed,
      still,
      time,
      uniforms,
    });
    return () => background.destroy();
  }, [
    atlas,
    colors,
    grain,
    interactive,
    palettes,
    paused,
    quality,
    scene,
    simulation,
    speed,
    still,
    time,
    uniforms,
  ]);

  return (
    <div
      className={cn(
        "group/background relative isolate overflow-hidden bg-background",
        className
      )}
      data-slot="background-canvas"
      ref={rootRef}
      {...rest}
    >
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 -z-10", FADE[fade])}
        data-slot="background-canvas-layer"
        style={{ opacity }}
      >
        {fallback ? (
          <div
            className="absolute inset-0 transition-opacity duration-300 group-data-[state=live]/background:opacity-0 group-data-[state=still]/background:opacity-0"
            data-slot="background-canvas-fallback"
            style={{ background: fallback }}
          />
        ) : null}
        <canvas
          className="absolute inset-0 block size-full opacity-0 transition-opacity duration-300 group-data-[state=live]/background:opacity-100 group-data-[state=still]/background:opacity-100"
          data-slot="background-canvas-canvas"
          ref={canvasRef}
        />
      </div>
      {children}
    </div>
  );
};

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type HTMLAttributes,
} from "react";
import { Glasstra } from "./render";
import type { GlassOptions } from "./types";

export type GlassProps = GlassOptions & HTMLAttributes<HTMLDivElement>;

/**
 * Wraps a div in adaptive glass. It uses effects, so in the Next.js App Router
 * import it from a client component (a file that starts with 'use client').
 */
export const Glass = forwardRef<HTMLDivElement, GlassProps>(function Glass(
  { material, intensity, blur, adapt, source, ...rest },
  forwardedRef,
) {
  const node = useRef<HTMLDivElement | null>(null);

  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      node.current = el;
      if (typeof forwardedRef === "function") forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [forwardedRef],
  );

  // Options: apply on mount and whenever they change, without removing the glass in between.
  useEffect(() => {
    if (node.current)
      Glasstra.apply(node.current, {
        material,
        intensity,
        blur,
        adapt,
        source,
      });
  }, [material, intensity, blur, adapt, source]);

  // Remove the material when the component unmounts.
  useEffect(() => {
    const el = node.current;
    return () => {
      if (el) Glasstra.remove(el);
    };
  }, []);

  return <div ref={setRef} {...rest} />;
});

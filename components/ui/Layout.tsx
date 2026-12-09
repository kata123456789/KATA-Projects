import type { HTMLAttributes } from "react";

export function PageContainer({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`mx-auto w-full max-w-[1512px] px-5 sm:px-8 lg:px-[clamp(32px,3.3vw,50px)] ${className}`} {...props} />;
}
export function Divider({ className = "", ...props }: HTMLAttributes<HTMLHRElement>) {
  return <hr className={`border-0 border-t border-solid border-border ${className}`} {...props} />;
}

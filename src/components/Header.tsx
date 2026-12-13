import type { ReactNode } from "react";

type HeaderProps = {
  rightSlot?: ReactNode;
};

export function Header({ rightSlot }: HeaderProps) {
  return (
    <header className="header">
      <h1 className="header-title">えつらん</h1>
      {rightSlot ? <div className="header-actions">{rightSlot}</div> : null}
    </header>
  );
}

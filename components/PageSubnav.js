"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "./LanguageProvider";

/**
 * Sticky bar of jump links for a long page (/about). `items` is a list of
 * [sectionId, label]. The section being read is marked (aria-current) and
 * kept in view inside the bar when it scrolls sideways on a phone.
 */
export default function PageSubnav({ items }) {
  const { t } = useLang();
  const [active, setActive] = useState(items[0][0]);
  const listRef = useRef(null);
  const ids = items.map(([id]) => id).join(",");

  useEffect(() => {
    const sections = ids
      .split(",")
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length || !("IntersectionObserver" in window)) return;

    // A section is "current" while it crosses a thin band just under the sticky bars.
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((entry) => entry.isIntersecting).pop();
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-160px 0px -70% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [ids]);

  // Keep the marked link visible when the bar itself overflows.
  useEffect(() => {
    const list = listRef.current;
    const link = list && list.querySelector('[aria-current="true"]');
    if (!link || list.scrollWidth <= list.clientWidth) return;
    // A relative move measured on screen, so it is the same in RTL and LTR.
    const linkBox = link.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    const delta = linkBox.left + linkBox.width / 2 - (listBox.left + listBox.width / 2);
    list.scrollBy({ left: delta, behavior: "smooth" });
  }, [active]);

  return (
    <nav className="page-subnav" aria-label={t("common.sectionsNav")}>
      <div className="container">
        <ul ref={listRef}>
          {items.map(([id, label]) => (
            <li key={id}>
              <a href={"#" + id} aria-current={active === id ? "true" : undefined}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

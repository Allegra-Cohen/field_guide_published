/** The usual "opens elsewhere" icon: a box with an arrow out of its top-right corner.
 *  `currentColor`, so it follows the title's colour and hover. Used by the fork and
 *  the list. Sized by `.fg-open-icon` in globals.css. */
export function OpenIcon() {
  return (
    <svg className="fg-open-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M9 2.5h4.5V7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 2.5 7.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

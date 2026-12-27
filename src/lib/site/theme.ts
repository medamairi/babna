/** Light or dark site: the visitor's own choice is kept in this browser, otherwise the site follows the phone. */
export const THEME_KEY = "babna:theme";

/** Runs in the page before the first paint (app/[locale]/layout.tsx), so a dark phone never flashes white. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})()`;

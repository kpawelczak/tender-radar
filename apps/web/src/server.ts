/**
 * Angular keeps the server build, and with it `renderPage` in `main.server.ts`, only when the build
 * has a server entry. Nothing runs this one: the pages are rendered ahead, never per request.
 */
export {};

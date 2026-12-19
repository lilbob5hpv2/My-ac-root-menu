// Ambient declarations for the Frida runtime globals the script uses at run
// time. The real objects come from frida-il2cpp-bridge / frida-gum when the
// script is loaded on the phone; these only let `tsc` check the file without
// frida's packages installed.

declare const console: any;
declare const Module: any;
declare const Interceptor: any;
declare const Memory: any;
declare const Process: any;
declare const File: any;
declare const NativeFunction: any;
declare const NativePointer: any;

declare function setTimeout(fn: any, ms?: number): any;
declare function setInterval(fn: any, ms?: number): any;
declare function clearTimeout(id: any): void;
declare function clearInterval(id: any): void;

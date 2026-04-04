(base) prds@PRATHAMESHs-MacBook-Air dpcg-club % npm run build
firebase deploy --only hosting

> @figma/my-make-file@0.0.1 build
> vite build

vite v6.3.5 building for production...
✓ 6 modules transformed.
✗ Build failed in 152ms
error during build:
[vite:esbuild] Transform failed with 4 errors:
/Users/prds/Documents/dpcg-club/src/app/components/Header.tsx:150:8: ERROR: Unexpected closing "nav" tag does not match opening "div" tag
/Users/prds/Documents/dpcg-club/src/app/components/Header.tsx:151:6: ERROR: Unexpected closing "header" tag does not match opening "nav" tag
/Users/prds/Documents/dpcg-club/src/app/components/Header.tsx:153:0: ERROR: The character "}" is not valid inside a JSX element
/Users/prds/Documents/dpcg-club/src/app/components/Header.tsx:153:1: ERROR: Unexpected end of file before a closing "header" tag
file: /Users/prds/Documents/dpcg-club/src/app/components/Header.tsx:150:8

Unexpected closing "nav" tag does not match opening "div" tag
148|              </div>
149|            )}
150|        </nav>
   |          ^
151|      </header>
152|    );

Unexpected closing "header" tag does not match opening "nav" tag
149|            )}
150|        </nav>
151|      </header>
   |        ^
152|    );
153|  }

The character "}" is not valid inside a JSX element
151|      </header>
152|    );
153|  }
   |  ^

Unexpected end of file before a closing "header" tag
151|      </header>
152|    );
153|  }
   |   ^

    at failureErrorWithLog (/Users/prds/Documents/dpcg-club/node_modules/esbuild/lib/main.js:1467:15)
    at /Users/prds/Documents/dpcg-club/node_modules/esbuild/lib/main.js:736:50
    at responseCallbacks.<computed> (/Users/prds/Documents/dpcg-club/node_modules/esbuild/lib/main.js:603:9)
    at handleIncomingPacket (/Users/prds/Documents/dpcg-club/node_modules/esbuild/lib/main.js:658:12)
    at Socket.readFromStdout (/Users/prds/Documents/dpcg-club/node_modules/esbuild/lib/main.js:581:7)
    at Socket.emit (node:events:508:20)
    at addChunk (node:internal/streams/readable:564:12)
    at readableAddChunkPushByteMode (node:internal/streams/readable:515:3)
    at Readable.push (node:internal/streams/readable:395:5)
    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)

=== Deploying to 'dpcg-club'...

i  deploying hosting
i  hosting[dpcg-club]: beginning deploy...

Error: Directory 'dist' for Hosting does not exist.
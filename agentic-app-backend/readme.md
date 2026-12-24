# Chroma
## Install chroma locally in projected
npm install chromadb @chorma-core/default-embed

## to run chroma
npx chroma run --path src/vector-data

# to stop chroma (run in another termina at same location)
pkill -9 node

# fix run error
modify src/bindings.ts / dist/cli.mjs and add this line
bindings.ts
} else if (arch === "x64") {
    binding = require("chromadb-js-bindings-win32-x64-msvc");
} else {

dist/cli.mjs.ts
} else if (arch === "x64") {
    binding = require2("chromadb-js-bindings-win32-x64-msvc");
} else 

# pgvector
postgres=# CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION
postgres=# CREATE DATABASE rag_vector_db;
CREATE DATABASE
postgres=# \c rag_vector_db
You are now connected to database "rag_vector_db" as user "postgres"
ragdb=#
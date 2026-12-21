export default {
  plugins: [
    {
      name: "serve-source-entry",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === "/" || req.url === "/index.html")
            req.url = "/dev.html";
          next();
        });
      },
    },
  ],
};

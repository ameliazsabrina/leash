// Serves the production Worker on gnoleash.pages.dev. The request is passed on unchanged.
const worker = {
  fetch(request, env) {
    return env.LEASH_WEB.fetch(request);
  },
};

export default worker;

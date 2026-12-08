const port = process.env.API_PORT;
if (!port) throw new Error('The setting API_PORT is missing');

export default { '/api': { target: `http://localhost:${port}` } };

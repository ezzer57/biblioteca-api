require('dotenv').config({ quiet: true });

const { createApp } = require('./app');
const { buildContainer } = require('./container');

const port = Number(process.env.PORT) || 3000;
const app = createApp(buildContainer());

app.listen(port, () => {
  console.log(`API rodando em http://localhost:${port}`);
});

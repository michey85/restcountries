import app from './app';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.listen(PORT, () => {
  console.log(`RESTCountries API v2 running on http://localhost:${PORT}/v2`);
});

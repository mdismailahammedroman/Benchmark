import app from "./app";
import http from "http";
import { envVar } from "./app/config/envVar";

const server = http.createServer(app);
const PORT = envVar.PORT || 5002;

server.listen(PORT, () => {
  console.log("server is runnig ", PORT);
});

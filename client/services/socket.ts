import { io } from "socket.io-client";

const SOCKET_URL = "http://10.145.19.166:4000"; // change to your backend IP
export const socket = io(SOCKET_URL, { transports: ["websocket"] });

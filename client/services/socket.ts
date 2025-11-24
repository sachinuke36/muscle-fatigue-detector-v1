import { io } from "socket.io-client";

const SOCKET_URL = "http://10.254.122.195:4000"; // change to your backend IP
export const socket = io(SOCKET_URL, { transports: ["websocket"] });


const express = require("express");
const cors = require("cors");
const livrosRoutes = require("./routes/livrosRoutes");
const pedidosRoutes = require("./routes/pedidosRoutes");
const app = express();

app.use(cors());
app.use(express.json());

app.use("/livros", livrosRoutes);
app.use("/pedidos", pedidosRoutes);
app.listen(3000, function() {
    console.log("Servidor rodando na porta 3000");
});

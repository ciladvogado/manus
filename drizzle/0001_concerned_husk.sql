CREATE TABLE `atendimentos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`pagamentoId` int NOT NULL,
	`cpfBeneficiario` varchar(14) NOT NULL,
	`nomeBeneficiario` varchar(255) NOT NULL,
	`dataConsulta` timestamp NOT NULL,
	`descricao` varchar(255) NOT NULL DEFAULT 'CONSULTA',
	`valorConsulta` decimal(10,2) NOT NULL,
	`arquivoKey` text,
	`arquivoUrl` text,
	`arquivoNome` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `atendimentos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `log_sistema` (
	`id` int AUTO_INCREMENT NOT NULL,
	`acao` varchar(100) NOT NULL,
	`dataHora` timestamp NOT NULL DEFAULT (now()),
	`idRegistro` varchar(64),
	`detalhes` text,
	`dispositivo` text,
	`ip` varchar(64),
	`tipo` enum('auditoria','acesso') NOT NULL DEFAULT 'auditoria',
	CONSTRAINT `log_sistema_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `pagamentos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cpfPagador` varchar(14) NOT NULL,
	`nomePagador` varchar(255) NOT NULL,
	`valorTotal` decimal(10,2) NOT NULL,
	`dataPagamento` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pagamentos_id` PRIMARY KEY(`id`)
);

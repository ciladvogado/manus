ALTER TABLE `atendimentos` ADD `reciboReceitaEmitido` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `atendimentos` ADD `reciboReceitaNumero` varchar(50);--> statement-breakpoint
ALTER TABLE `atendimentos` ADD `reciboReceitaData` timestamp;
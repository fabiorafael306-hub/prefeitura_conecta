BEGIN;

ALTER TABLE protocolos
DROP CONSTRAINT protocolos_status_check;

ALTER TABLE protocolos
    ADD CONSTRAINT protocolos_status_check
        CHECK (
            status IN (
                       'EM_ANALISE',
                       'EM_TRIAGEM',
                       'EM_ABERTO',
                       'CONCLUIDO'
                )
            );

COMMIT;
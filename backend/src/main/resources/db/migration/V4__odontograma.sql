-- Odontograma: achados do exame clínico. O odontograma em si é uma projeção (ver docs/adr/0003):
-- achados ativos + procedimentos planejados + procedimentos realizados.

-- Condição que o procedimento deixa no dente quando realizado (nulo = não muda o desenho).
alter table procedimento add column resultado varchar(20);

update procedimento set resultado = case nome
    when 'Selante' then 'SELANTE'
    when 'Exodontia simples' then 'AUSENTE'
    when 'Exodontia de dente incluso' then 'AUSENTE'
    when 'Tratamento endodôntico (canal)' then 'ENDODONTIA'
    when 'Coroa protética' then 'COROA'
    when 'Implante dentário' then 'IMPLANTE'
    when 'Restauração em resina composta' then 'RESTAURACAO'
    when 'Restauração em ionômero de vidro' then 'RESTAURACAO'
    when 'Restauração em amálgama' then 'RESTAURACAO'
end;

alter table procedimento add constraint ck_procedimento_resultado check (
    resultado in ('CARIE', 'FRATURA', 'RESTAURACAO', 'SELANTE', 'ENDODONTIA', 'COROA', 'IMPLANTE', 'AUSENTE')
);

create table achado (
    id                uuid primary key,
    paciente_id       uuid         not null references paciente (id),
    dente             smallint     not null,
    condicao          varchar(20)  not null,
    faces             varchar(20),
    observacao        varchar(500),
    observado_em      date         not null,
    registrado_por    uuid         not null references usuario (id),
    -- Tratamento planejado a partir do achado: realizado, resolve o achado (derivado, não copiado).
    tratamento_id     uuid references procedimento_clinico (id),
    -- Resolvido sem procedimento vinculado (ex.: tratado em outra clínica).
    resolvido_em      date,
    anulado_em        timestamptz,
    anulado_por       uuid references usuario (id),
    motivo_anulacao   varchar(500),
    versao            bigint       not null,
    criado_em         timestamptz  not null,
    criado_por        uuid references usuario (id),
    atualizado_em     timestamptz  not null,
    atualizado_por    uuid references usuario (id),

    constraint ck_achado_dente check (dente_fdi_valido(dente)),
    constraint ck_achado_condicao check (
        condicao in ('CARIE', 'FRATURA', 'RESTAURACAO', 'SELANTE', 'ENDODONTIA', 'COROA', 'IMPLANTE', 'AUSENTE')
    ),
    constraint ck_achado_faces check (
        (condicao in ('CARIE', 'RESTAURACAO')) = (faces is not null)
        and (faces is null or faces ~ '^(M|D|O_I|V|L_P)(,(M|D|O_I|V|L_P)){0,4}$')
    ),
    constraint ck_achado_resolucao check (resolvido_em >= observado_em),
    constraint ck_achado_anulacao check (
        (anulado_em is null) = (anulado_por is null)
        and (anulado_em is null) = (motivo_anulacao is null)
    )
);

create index ix_achado_paciente on achado (paciente_id, dente);
create unique index uk_achado_tratamento on achado (tratamento_id) where tratamento_id is not null;

create table achado_aud (
    id                uuid     not null,
    rev               bigint   not null references revisao (id),
    revtype           smallint not null,
    paciente_id       uuid,
    dente             smallint,
    condicao          varchar(20),
    faces             varchar(20),
    observacao        varchar(500),
    observado_em      date,
    registrado_por    uuid,
    tratamento_id     uuid,
    resolvido_em      date,
    anulado_em        timestamptz,
    anulado_por       uuid,
    motivo_anulacao   varchar(500),
    primary key (id, rev)
);

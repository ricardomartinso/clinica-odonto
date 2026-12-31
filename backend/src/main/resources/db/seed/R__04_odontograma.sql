-- DADOS FICTÍCIOS, carregados apenas no perfil "dev": achados de exame para o odontograma.
-- Idempotente: IDs fixos + ON CONFLICT. Para recriar do zero: docker compose down -v

insert into achado (id, paciente_id, dente, condicao, faces, observacao, observado_em, registrado_por, tratamento_id,
                    versao, criado_em, criado_por, atualizado_em, atualizado_por)
select dados.id::uuid, dados.paciente_id::uuid, dados.dente, dados.condicao, dados.faces, dados.observacao,
       current_date - dados.dias, dados.dentista::uuid, dados.tratamento_id::uuid,
       0, now() - dados.dias * interval '1 day', dados.dentista::uuid,
       now() - dados.dias * interval '1 day', dados.dentista::uuid
from (values
    -- Paciente 1: cárie do 16 já tratada (restauração realizada) e a do 26 com tratamento planejado
    ('01950000-0000-7000-8000-000000000001', '01910000-0000-7000-8000-000000000001', 16::smallint, 'CARIE', 'M,O_I', null,
     60, '01900000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000003'),
    ('01950000-0000-7000-8000-000000000002', '01910000-0000-7000-8000-000000000001', 26::smallint, 'CARIE', 'O_I', null,
     60, '01900000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000004'),
    ('01950000-0000-7000-8000-000000000003', '01910000-0000-7000-8000-000000000001', 18::smallint, 'AUSENTE', null, null,
     60, '01900000-0000-7000-8000-000000000001', null),
    ('01950000-0000-7000-8000-000000000004', '01910000-0000-7000-8000-000000000001', 28::smallint, 'AUSENTE', null, null,
     60, '01900000-0000-7000-8000-000000000001', null),
    ('01950000-0000-7000-8000-000000000005', '01910000-0000-7000-8000-000000000001', 36::smallint, 'ENDODONTIA', null,
     'Tratado em outra clínica', 60, '01900000-0000-7000-8000-000000000001', null),
    ('01950000-0000-7000-8000-000000000006', '01910000-0000-7000-8000-000000000001', 36::smallint, 'COROA', null, null,
     60, '01900000-0000-7000-8000-000000000001', null),
    ('01950000-0000-7000-8000-000000000007', '01910000-0000-7000-8000-000000000001', 46::smallint, 'RESTAURACAO', 'D,O_I',
     'Amálgama antigo, bem adaptado', 60, '01900000-0000-7000-8000-000000000001', null),
    ('01950000-0000-7000-8000-000000000008', '01910000-0000-7000-8000-000000000001', 21::smallint, 'FRATURA', null,
     'Fratura do ângulo mesial', 30, '01900000-0000-7000-8000-000000000001', null),
    -- Paciente 4 (idoso)
    ('01950000-0000-7000-8000-000000000009', '01910000-0000-7000-8000-000000000004', 46::smallint, 'ENDODONTIA', null, null,
     10, '01900000-0000-7000-8000-000000000002', null),
    ('01950000-0000-7000-8000-000000000010', '01910000-0000-7000-8000-000000000004', 36::smallint, 'IMPLANTE', null, null,
     10, '01900000-0000-7000-8000-000000000002', null),
    ('01950000-0000-7000-8000-000000000011', '01910000-0000-7000-8000-000000000004', 14::smallint, 'AUSENTE', null, null,
     10, '01900000-0000-7000-8000-000000000002', null),
    ('01950000-0000-7000-8000-000000000012', '01910000-0000-7000-8000-000000000004', 33::smallint, 'CARIE', 'V', null,
     10, '01900000-0000-7000-8000-000000000002', null),
    -- Paciente 3 (criança, dentição mista)
    ('01950000-0000-7000-8000-000000000013', '01910000-0000-7000-8000-000000000003', 54::smallint, 'CARIE', 'D,O_I', null,
     5, '01900000-0000-7000-8000-000000000001', null),
    ('01950000-0000-7000-8000-000000000014', '01910000-0000-7000-8000-000000000003', 16::smallint, 'SELANTE', null, null,
     5, '01900000-0000-7000-8000-000000000001', null)
) as dados (id, paciente_id, dente, condicao, faces, observacao, dias, dentista, tratamento_id)
on conflict (id) do nothing;

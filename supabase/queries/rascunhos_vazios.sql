-- Lista os rascunhos de romaneio "vazios" (gravados pela metade: sem pedidos e sem itens).
-- Confira a lista antes de apagar.
SELECT r.id, r.numero, r.destino, r.motorista, r.valor_total_carga, r.created_at
FROM romaneios r
WHERE r.is_rascunho = true
  AND NOT EXISTS (SELECT 1 FROM romaneio_pedidos p WHERE p.romaneio_id = r.id)
  AND NOT EXISTS (SELECT 1 FROM romaneio_itens i WHERE i.romaneio_id = r.id)
ORDER BY r.created_at DESC;

-- Para apagar todos os vazios (só depois de conferir a lista acima):
-- DELETE FROM romaneios r
-- WHERE r.is_rascunho = true
--   AND NOT EXISTS (SELECT 1 FROM romaneio_pedidos p WHERE p.romaneio_id = r.id)
--   AND NOT EXISTS (SELECT 1 FROM romaneio_itens i WHERE i.romaneio_id = r.id);

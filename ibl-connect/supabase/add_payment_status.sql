-- 1. Agregar columna de estado a la tabla de pagos
ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';

-- 2. Actualizar los pagos antiguos a 'completed' para que no queden 'pending'
UPDATE public.payments 
SET status = 'completed' 
WHERE status = 'pending';

-- 3. Eliminar el trigger que marcaba automáticamente la materia como 'pagada' al registrar un pago
-- Ya que ahora el estudiante "reporta" el pago y Finanzas lo aprueba manualmente.
DROP TRIGGER IF EXISTS payments_mark_paid ON public.payments;

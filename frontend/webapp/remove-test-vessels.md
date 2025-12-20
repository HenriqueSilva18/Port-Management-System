# Como Remover Navios de Teste da Visualização 3D

## O Problema
Os navios na visualização 3D são criados automaticamente a partir de **notificações aprovadas** (status = 1) no backend.

## Solução 1: Limpar Notificações de Teste no Backend

Verifica a base de dados para notificações com:
- `vesselIMO` suspeito (ex: "Titanic", "RMS", "TEST")
- `status = 1` (Approved)
- Sem `assignedDock` válido

```sql
-- Ver todas as notificações aprovadas
SELECT id, vesselIMO, assignedDock, status, expectedArrival, expectedDeparture
FROM Notifications
WHERE status = 1;

-- Remover notificações de teste
DELETE FROM Notifications
WHERE vesselIMO LIKE '%Titanic%' OR vesselIMO LIKE '%TEST%';
```

## Solução 2: Filtrar no Frontend

Edita `frontend/webapp/src/app/features/visualization3d/vessels.ts` linha 69-94:

```typescript
createVesselsFromNotifications(notifications: NotificationDto[]): number {
  const now = new Date();
  const savedStates = this.getAllSavedStates();

  const activeNotifications = notifications.filter(notification => {
    if (!notification.id) return false;

    // ADICIONA ESTE FILTRO PARA REMOVER NAVIOS DE TESTE
    if (notification.vesselIMO?.toLowerCase().includes('titanic') ||
        notification.vesselIMO?.toLowerCase().includes('test') ||
        notification.vesselIMO?.toLowerCase().includes('rms')) {
      console.log(`Skipping test vessel: ${notification.vesselIMO}`);
      return false;
    }

    // Keep the notification if the vessel was on screen before a refresh.
    if (savedStates && savedStates[notification.id]) {
      return true;
    }

    // Otherwise, only create new vessels if their departure time is in the future.
    if (!notification.expectedDeparture) return true;
    const departureTime = new Date(notification.expectedDeparture);
    return departureTime > now;
  });

  console.log(`Displaying ${activeNotifications.length} active vessel visits.`);

  activeNotifications.forEach(notification => {
    if (notification.id) {
      this.createVessel(notification);
    }
  });

  return this.vessels.size;
}
```

## Solução 3: Limpar LocalStorage

O sistema guarda o estado dos navios no localStorage. Limpa com:

```javascript
// No browser console (F12)
localStorage.removeItem('vesselStates');
location.reload();
```

## Como Identificar o Navio

1. Abre o browser console (F12)
2. Procura por logs: `"Displaying X active vessel visits"`
3. Verifica os IMOs listados
4. Identifica qual é o navio "Titanic"

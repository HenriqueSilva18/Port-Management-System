# US2.2.5 – Register Shipping Agent Organization
## 2. Analysis

### 2.1. Domain Model (Contextual / Conceptual)

Nesta US introduzimos o conceito **Shipping Agent Organization** (SAO) e os seus **Representatives**.

**Entidades e relações principais**
- **ShippingAgentOrganization**
  - Id (UUID)
  - LegalName
  - AlternativeName
  - Address
  - TaxNumber (único)
  - Active (bool)
- **ShippingAgentRepresentative**
  - Id (UUID)
  - Name
  - CitizenId
  - Nationality
  - Email (único)
  - Phone
  - Active (bool)
  - OrganizationId (FK → SAO)

**Cardinalidades**
- `ShippingAgentOrganization 1 ── 1..* ShippingAgentRepresentative`
  (a organização **tem pelo menos 1** representante no registo inicial)

**Restrições funcionais / regras**
- **R1**: `TaxNumber` é **obrigatório e único** por organização.
- **R2**: No registo de uma SAO tem de existir **>= 1 Representative**.
- **R3**: `Email` de Representative é **válido** e **único** (autenticação/avisos).
- **R4**: Representative pertence a **exatamente 1** organização.

**Diagrama (conceptual)**
- Ver `svg/US2.2.5-Domain-View.svg`.

---

### 2.2. Dependências

- Depende de **US2.2.6 – Manage Shipping Agent Representatives**, pois a criação da organização requer pelo menos um Representative válido (mas o fluxo de criação pode tratar ambos atomica/transactionalmente nesta US).

---

### 2.3. Requisitos Não Funcionais (NFR)

- **NFR-1 Segurança**: validação de dados; emails únicos; proteção contra enumeração de tax numbers.
- **NFR-2 Fiabilidade**: operação de criação deve ser **transacional** (org + reps).
- **NFR-3 Observabilidade**: logging de tentativas falhadas (violação de unicidade).
- **NFR-4 Usabilidade**: feedback claro de validação (taxNumber duplicado; email inválido/duplicado).

---

### 2.4. Casos de Uso (detalhe)

**UC-Create SAO**
1. Officer pede “Register Shipping Agent Organization”.
2. Sistema apresenta formulário (org + lista dinâmica de reps).
3. Officer preenche org e **>=1 rep**.
4. Sistema valida dados e unicidades.
5. Sistema confirma resumo; Officer confirma.
6. Sistema persiste e devolve sucesso.

**UC-Update SAO**
1. Officer seleciona organização existente.
2. Sistema mostra dados atuais.
3. Officer altera campos (exceto Id).
4. Sistema valida (incl. unicidade de `TaxNumber`).
5. Sistema persiste e devolve sucesso.

---

### 2.5. Dados de Entrada e Saída

**Entrada (Create)**
```json
{
  "legalName": "OceanGate Logistics, S.A.",
  "alternativeName": "OceanGate",
  "address": "Rua do Porto 123, Porto",
  "taxNumber": "PT509999999",
  "representatives": [
    {"name":"Maria Santos","citizenId":"12345678","nationality":"PT","email":"maria@oceangate.com","phone":"+351912345678"}
  ]
}

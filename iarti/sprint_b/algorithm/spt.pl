% Heurística: Menor Tempo de Processamento (SPT)

% Heurística SPT
heuristic_spt(SeqTripletsH, SDelaysH) :-
    findall((ProcessingTime, V),                            % Encontra todos os navios e os seus tempos de processamento.
            (   vessel(V, _, _, TUnload, TLoad),
                ProcessingTime is TUnload + TLoad
            ),
            LPV),
    sort(LPV, LPVSorted),                                   % Ordena os navios por tempo de processamento (o menor primeiro).
    obtain_vessels(LPVSorted, SeqV),                        % Extrai a sequência de navios ordenada.
    sequence_temporization(SeqV, SeqTripletsH),             % Calcula o tempo de agendamento para a sequência.
    sum_delays(SeqTripletsH, SDelaysH), !.                  % Calcula o atraso total para a sequência.

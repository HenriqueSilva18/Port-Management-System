% Heurística: Menor Tempo de Processamento Ponderado (WSPT)

% Heurística WSPT
heuristic_wspt(SeqTripletsH, SDelaysH) :-
    findall((WeightedTime, V),                              % Encontra todos os navios e os seus tempos ponderados.
            (   vessel(V, TIn, _, TUnload, TLoad),
                ProcessingTime is TUnload + TLoad,
                WeightedTime is TIn + ProcessingTime        % O peso é Tempo de Chegada + Tempo de Processamento.
            ),
            LWV),
    sort(LWV, LWVSorted),                                   % Ordena os navios por tempo ponderado (o menor primeiro).
    obtain_vessels(LWVSorted, SeqV),                        % Extrai a sequência de navios ordenada.
    sequence_temporization(SeqV, SeqTripletsH),             % Calcula o tempo de agendamento para a sequência.
    sum_delays(SeqTripletsH, SDelaysH), !.                  % Calcula o atraso total para a sequência.

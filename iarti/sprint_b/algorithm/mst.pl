% Heurística: Menor Tempo de Folga (MST)

% Heurística MST
heuristic_mst(SeqTripletsH, SDelaysH) :-
    findall((SlackTime, V),                                 % Encontra todos os navios e os seus tempos de folga.
            (   vessel(V, TIn, TDep, TUnload, TLoad),
                SlackTime is TDep - (TIn + TUnload + TLoad)
            ),
            LSV),
    sort(LSV, LSVSorted),                                   % Ordena os navios por tempo de folga (o mínimo primeiro).
    obtain_vessels(LSVSorted, SeqV),                        % Extrai a sequência de navios ordenada.
    sequence_temporization(SeqV, SeqTripletsH),             % Calcula o tempo de agendamento para a sequência.
    sum_delays(SeqTripletsH, SDelaysH), !.                  % Calcula o atraso total para a sequência.

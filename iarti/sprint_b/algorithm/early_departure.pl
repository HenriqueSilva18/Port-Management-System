% Heurística: Tempo de Partida Mais Cedo (EDT)

heuristic_early_departure_time(SeqTripletsH,SDelaysH):-
    findall((Departure,V),vessel(V,_,Departure,_,_),LDV),       % Encontra todos os navios e os seus tempos de partida.
    sort(LDV,LDVSorted),                                        % Ordena os navios por tempo de partida (o mais cedo primeiro).
    obtain_vessels(LDVSorted,SeqV),                             % Extrai a sequência de navios ordenada.
    sequence_temporization(SeqV,SeqTripletsH),                  % Calcula o tempo de agendamento para a sequência.
    sum_delays(SeqTripletsH,SDelaysH),!.                        % Calcula o atraso total para a sequência.

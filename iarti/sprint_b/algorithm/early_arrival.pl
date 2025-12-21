% Heurística: Tempo de Chegada Mais Cedo (EAT)

heuristic_early_arrival_time(SeqTripletsH,SDelaysH):-
    findall((Arrival,V),vessel(V,Arrival,_,_,_),LAV),       % Encontra todos os navios e os seus tempos de chegada.
    sort(LAV,LAVSorted),                                    % Ordena os navios por tempo de chegada (o mais cedo primeiro).
    obtain_vessels(LAVSorted,SeqV),                         % Extrai a sequência de navios ordenada.
    sequence_temporization(SeqV,SeqTripletsH),              % Calcula o tempo de agendamento para a sequência.
    sum_delays(SeqTripletsH,SDelaysH),!.                    % Calcula o atraso total para a sequência.

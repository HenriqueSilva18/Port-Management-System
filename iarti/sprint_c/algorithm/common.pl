% Predicados comuns para os algoritmos de agendamento de navios.

% Predicados comuns para os algoritmos de agendamento de navios.

% :- consult('../data/test_data.pl'). % Commented out - vessel data loaded dynamically by test files
:- dynamic vessel/5.

% --- Predicados Partilhados ---

% Calcula os tempos de início e fim para uma sequência de navios.
sequence_temporization(LV,SeqTriplets):-
    sequence_temporization1(0,LV,SeqTriplets).              % Inicia o processo recursivo com tempo inicial 0.

sequence_temporization1(_,[],[]).                           % Caso base: a lista de navios está vazia.
sequence_temporization1(EndPrevSeq,[V|LV],[(V,TInUnload,TEndLoad)|SeqTriplets]):-
    vessel(V,TIn,_,TUnload,TLoad),                          % Obtém os dados do navio atual.
    (   (TIn > EndPrevSeq,!, TInUnload is TIn)              % Se a chegada do navio for depois do fim anterior, o cais está livre.
    ;   TInUnload is EndPrevSeq+1                           % Caso contrário, o navio tem de esperar que o anterior termine.
    ),
    TEndLoad is TInUnload + TUnload+TLoad -1,               % Calcula o tempo de fim da operação para o navio atual.
    sequence_temporization1(TEndLoad,LV,SeqTriplets).       % Chama recursivamente para o resto da lista.

% Calcula o atraso total de partida para uma sequência temporizada.
sum_delays([],0).                                           % Caso base: não há mais navios, o atraso é zero.

sum_delays([(V,_,TEndLoad)|LV],S):-
    vessel(V,_,TDep,_,_),                                   % Obtém a hora de partida agendada do navio.
    TPossibleDep is TEndLoad+1,                             % A partida só pode ocorrer após a conclusão da carga/descarga.
    (   (TPossibleDep > TDep,!,SV is TPossibleDep-TDep)      % Se a partida possível for depois da agendada, calcula o atraso.
    ;   SV is 0                                             % Caso contrário, não há atraso para este navio.
    ),
    sum_delays(LV,SLV),                                     % Calcula o atraso para os restantes navios.
    S is SV+SLV.                                            % Soma o atraso do navio atual com o dos restantes.

% Extrai os nomes dos navios de uma lista de tuplos (Chave, Navio).
obtain_vessels([],[]).                                      % Caso base: a lista de entrada está vazia.
obtain_vessels([(_,V)|LAV],[V|LV]):-obtain_vessels(LAV,LV).  % Extrai o nome do navio e continua recursivamente.

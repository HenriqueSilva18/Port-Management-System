:- module(genetic, [run_genetic/2, generate/0]).

:- dynamic generations/1.
:- dynamic population/1.
:- dynamic prob_crossover/1.
:- dynamic prob_mutation/1.
:- dynamic vessel/5.
:- dynamic vessels/1.

% Load common.pl into the user module only if vessel/5 is not already defined
% This prevents overwriting larger datasets (e.g., test_data_v2.pl with 30 vessels)
:- ((user:current_predicate(vessel/5), user:vessel(_,_,_,_,_)), !, true
   ; user:consult('common.pl')).

% vessels(10). % Removed static fact

setup_vessels_count :-
    findall(V, user:vessel(V, _, _, _, _), VesselsList),
    length(VesselsList, NumT),
    (retract(vessels(_)) ; true),
    asserta(vessels(NumT)).


% parameters initialization
initialize:-write('Number of new generations: '),read(NG), 			
    (retract(generations(_));true), asserta(generations(NG)),
	write('Population size: '),read(PS),
	(retract(population(_));true), asserta(population(PS)),
	write('Probability of crossover (%):'), read(P1),
	PC is P1/100, 
	(retract(prob_crossover(_));true), 	asserta(prob_crossover(PC)),
	write('Probability of mutation (%):'), read(P2),
	PM is P2/100, 
	(retract(prob_mutation(_));true), asserta(prob_mutation(PM)).

generate:-
    initialize,
    get_time(Ti),
    setup_vessels_count,
    generate_population(Pop),
    get_time(Tf),
    Time is Tf-Ti,
    write('Pop='),write(Pop),nl,
    evaluate_population(Pop,PopValue),
    write('PopValue='),write(PopValue),nl,
    order_population(PopValue,PopOrd),
    generations(NG),
    generate_generation(0,NG,PopOrd,_, false),
    write('Comp. Time = '),write(Time),nl.

generate_population(Pop):-
    population(PopSize),
    vessels(NumT),
    findall(Vessel, user:vessel(Vessel, _, _, _, _), VesselsList),
    generate_population(PopSize,VesselsList,NumT,Pop).

generate_population(0,_,_,[]):-!.
generate_population(PopSize,VesselsList,NumT,[Ind|Rest]):-
    PopSize1 is PopSize-1,
    generate_population(PopSize1,VesselsList,NumT,Rest),
    generate_individual(VesselsList,NumT,Ind),
    not(member(Ind,Rest)).
generate_population(PopSize,VesselsList,NumT,L):-
    generate_population(PopSize,VesselsList,NumT,L).
    


generate_individual([G],1,[G]):-!.

generate_individual(VesselsList,NumT,[G|Rest]):-
    NumTemp is NumT + 1, % to use with random
    random(1,NumTemp,N),
    remove(N,VesselsList,G,NewList),
    NumT1 is NumT-1,
    generate_individual(NewList,NumT1,Rest).

remove(1,[G|Rest],G,Rest).
remove(N,[G1|Rest],G,[G1|Rest1]):- N1 is N-1,
            remove(N1,Rest,G,Rest1).


% =======================================================
% AVALIAÇÃO CORRIGIDA (Compatível com bsort)
% =======================================================

evaluate_population([], []).
evaluate_population([Ind|Rest], [Ind*V|Rest1]) :- % CORREÇÃO: Voltámos a Ind*V
    evaluate(Ind, V),
    evaluate_population(Rest, Rest1).

evaluate(Seq, V) :-
    % Chama os predicados do ficheiro comum (common.pl)
    user:sequence_temporization(Seq, SeqTriplets),
    user:sum_delays(SeqTriplets, V).

order_population(PopValue,PopValueOrd):-
    bsort(PopValue,PopValueOrd).

bsort([X],[X]):-!.
bsort([X|Xs],Ys):-
    bsort(Xs,Zs),
    bchange([X|Zs],Ys).


bchange([X],[X]):-!.

bchange([X*VX,Y*VY|L1],[Y*VY|L2]):-
    VX>VY,!,
    bchange([X*VX|L1],L2).

bchange([X|L1],[X|L2]):-bchange(L1,L2).
    
% Caso Base
generate_generation(G, G, Pop, Pop, Silent) :- !,
    maybe_write(Silent, G, Pop).

% Passo Recursivo
generate_generation(N, G, Pop, PopFinal, Silent) :-
    maybe_write(Silent, N, Pop),

    % 1. Elitismo: Guardar o Melhor
    Pop = [MelhorIndividuo | _],

    % 2. Evolução
    crossover(Pop, NPop1),
    mutation(NPop1, NPop),
    evaluate_population(NPop, NPopValue),

    % 3. Juntar e Ordenar (Elitismo)
    append([MelhorIndividuo], NPopValue, NPopExpandida),
    order_population(NPopExpandida, NPopOrdenadaTotal),
    
    % 4. Manter tamanho
    retira_ultimo(NPopOrdenadaTotal, NPopFinalPasso),

    N1 is N + 1,
    % Passamos o argumento Silent para a próxima geração
    generate_generation(N1, G, NPopFinalPasso, PopFinal, Silent).


% Escreve apenas se não estiver em modo silencioso
maybe_write(true, _, _) :- !. % Se Silent=true, não faz nada
maybe_write(false, N, Pop) :- 
    write('Generation '), write(N), write(':'), nl, write(Pop), nl.

% Predicado auxiliar para remover o último elemento de uma lista
retira_ultimo([_], []).
retira_ultimo([X|Xs], [X|Ys]) :- retira_ultimo(Xs, Ys).

generate_crossover_points(P1,P2):- generate_crossover_points1(P1,P2).

generate_crossover_points1(P1,P2):-
	vessels(N),
	NTemp is N+1,
	random(1,NTemp,P11),
	random(1,NTemp,P21),
	P11\==P21,!,
	((P11<P21,!,P1=P11,P2=P21);P1=P21,P2=P11).
generate_crossover_points1(P1,P2):-
	generate_crossover_points1(P1,P2).


crossover([ ],[ ]).
crossover([Ind*_],[Ind]).
crossover([Ind1*_,Ind2*_|Rest],[NInd1,NInd2|Rest1]):-
	generate_crossover_points(P1,P2),
	prob_crossover(Pcruz),random(0.0,1.0,Pc),
	((Pc =< Pcruz,!,
        cross(Ind1,Ind2,P1,P2,NInd1),
	  cross(Ind2,Ind1,P1,P2,NInd2))
	;
	(NInd1=Ind1,NInd2=Ind2)),
	crossover(Rest,Rest1).

fillh([ ],[ ]).

fillh([_|R1],[h|R2]):-
	fillh(R1,R2).

sublist(L1,I1,I2,L):-I1 < I2,!,
    sublist1(L1,I1,I2,L).

sublist(L1,I1,I2,L):-sublist1(L1,I2,I1,L).

sublist1([X|R1],1,1,[X|H]):-!, fillh(R1,H).

sublist1([X|R1],1,N2,[X|R2]):-!,N3 is N2 - 1,
	sublist1(R1,1,N3,R2).

sublist1([_|R1],N1,N2,[h|R2]):-N3 is N1 - 1,
		N4 is N2 - 1,
		sublist1(R1,N3,N4,R2).

rotate_right(L,K,L1):- vessels(N),
	T is N - K,
	rr(T,L,L1).

rr(0,L,L):-!.

rr(N,[X|R],R2):- N1 is N - 1,
	append(R,[X],R1),
	rr(N1,R1,R2).

remove([],_,[]):-!.

remove([X|R1],L,[X|R2]):- not(member(X,L)),!,
        remove(R1,L,R2).

remove([_|R1],L,R2):-
    remove(R1,L,R2).

insert([],L,_,L):-!.
insert([X|R],L,N,L2):-
    vessels(T),
    ((N>T,!,N1 is N mod T);N1 = N),
    insert1(X,N1,L,L1),
    N2 is N + 1,
    insert(R,L1,N2,L2).


insert1(X,1,L,[X|L]):-!.
insert1(X,N,[Y|L],[Y|L1]):-
    N1 is N-1,
    insert1(X,N1,L,L1).

cross(Ind1,Ind2,P1,P2,NInd11):-
    sublist(Ind1,P1,P2,Sub1),
    vessels(NumT),
    R is NumT-P2,
    rotate_right(Ind2,R,Ind21),
    remove(Ind21,Sub1,Sub2),
    P3 is P2 + 1,
    insert(Sub2,Sub1,P3,NInd1),
    removeh(NInd1,NInd11).


removeh([],[]).

removeh([h|R1],R2):-!,
    removeh(R1,R2).

removeh([X|R1],[X|R2]):-
    removeh(R1,R2).

mutation([],[]).
mutation([Ind|Rest],[NInd|Rest1]):-
	prob_mutation(Pmut),
	random(0.0,1.0,Pm),
	((Pm < Pmut,!,mutacao1(Ind,NInd));NInd = Ind),
	mutation(Rest,Rest1).

mutacao1(Ind,NInd):-
	generate_crossover_points(P1,P2),
	mutacao22(Ind,P1,P2,NInd).

mutacao22([G1|Ind],1,P2,[G2|NInd]):-
	!, P21 is P2-1,
	mutacao23(G1,P21,Ind,G2,NInd).
mutacao22([G|Ind],P1,P2,[G|NInd]):-
	P11 is P1-1, P21 is P2-1,
	mutacao22(Ind,P11,P21,NInd).

mutacao23(G1,1,[G2|Ind],G2,[G1|Ind]):-!.
mutacao23(G1,P,[G|Ind],G2,[G|NInd]):-
	P1 is P-1,
	mutacao23(G1,P1,Ind,G2,NInd).
	
	
% =======================================================
% INTEGRAÇÃO COM RUN_ALL_TESTS
% =======================================================

run_genetic(BestSeqTriplets, BestDelay) :-
    % 1. Parâmetros fixos para o teste
    (retract(generations(_));true), asserta(generations(900)),
    (retract(population(_));true), asserta(population(6)),
    (retract(prob_crossover(_));true), asserta(prob_crossover(0.8)),
    (retract(prob_mutation(_));true), asserta(prob_mutation(0.65)),

    % 2. Inicialização
    setup_vessels_count,
    generate_population(Pop),
    evaluate_population(Pop, PopValue),
    order_population(PopValue, PopOrd),
    
    % 3. Evolução (Silenciosa)
    generations(NG),
    generate_generation(0, NG, PopOrd, FinalPop, true),
    
    % 4. Extrair o melhor resultado
    FinalPop = [BestSeqSimple*BestDelay | _],
    
    user:sequence_temporization(BestSeqSimple, BestSeqTriplets).
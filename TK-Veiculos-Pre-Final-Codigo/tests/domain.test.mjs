import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,financials,vehicleResult,expenseTotal,dateAgo,inPeriod} from '../data.js';

test('consignado desconta proprietário e despesas, sem tratar a venda inteira como receita da loja',()=>{
 const state=initialState();const v=state.vehicles.find(v=>v.id==='TK-011');
 assert.equal(vehicleResult(state,v),4250);
 const before=financials(state,'all');assert.equal(before.due,54900);
 v.ownerPaid=true;const after=financials(state,'all');
 assert.equal(after.due,0);assert.equal(after.net,before.net);
});
test('capital em estoque inclui apenas aquisição e despesas dos veículos próprios ativos',()=>{
 const state=initialState();const initial=financials(state,'all').invested;
 const own=state.vehicles.find(v=>v.id==='TK-001');const investedInVehicle=own.cost+expenseTotal(state,own.id);
 own.status='Vendido';own.soldDate=dateAgo(0);own.soldPrice=65000;
 assert.equal(financials(state,'all').invested,initial-investedInVehicle);
});
test('despesa geral reduz resultado uma única vez e respeita o período',()=>{
 const state=initialState();const initial=financials(state,'month');
 state.expenses.push({id:'TEST',vehicleId:'',description:'Teste',amount:700,date:dateAgo(0)});
 const after=financials(state,'month');assert.equal(after.net,initial.net-700);
 assert.equal(after.result,initial.result);assert.equal(after.overhead,initial.overhead+700);
});
test('filtro dos últimos 90 dias inclui limite e exclui datas anteriores',()=>{
 assert.equal(inPeriod(dateAgo(89),'90'),true);
 assert.equal(inPeriod(dateAgo(90),'90'),false);
 assert.equal(inPeriod(dateAgo(0),'90'),true);
 assert.equal(inPeriod(dateAgo(-1),'90'),false);
 assert.equal(inPeriod('','all'),false);
});
test('despesa de preparação reduz resultado de venda sem duplicar despesas gerais',()=>{
 const state=initialState();const before=financials(state,'all');
 state.expenses.push({id:'TEST2',vehicleId:'TK-010',description:'Preparação',amount:330,date:dateAgo(0)});
 const after=financials(state,'all');assert.equal(after.net,before.net-330);assert.equal(after.overhead,before.overhead);
});

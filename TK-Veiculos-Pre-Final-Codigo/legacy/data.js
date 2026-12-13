// Dados inteiramente fictícios. Fotos ilustrativas: consulte CREDITS.md.
export const CONTACT_URL = 'https://tk-veiculos.vercel.app/';
export const STORAGE_KEY = 'tk-veiculos-preview-v1';
export const STATUSES = ['Disponível', 'Em negociação', 'Reservado', 'Em preparação', 'Vendido'];
export const today = () => new Date().toLocaleDateString('en-CA');
export function dateAgo(days) {
  const d = new Date(); d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function initialState() {
  const common = {transmission:'Manual',fuel:'Flex',published:true,features:['Ar-condicionado','Direção assistida','Vidros elétricos'],notes:'',owner:'',ownerValue:0,ownerPaid:false,soldPrice:0,soldDate:'',reservationDate:'',photos:[],history:[]};
  const raw = [
    ['001','Chevrolet','Onix','1.4 Activ',2020,58400,66900,56500,'Próprio','Varejo','Disponível',18,'onix'],
    ['002','Hyundai','HB20','1.0 Unique',2019,71200,57900,0,'Consignado','Varejo','Disponível',12,'hb20'],
    ['003','Chevrolet','Celta','1.4 LS',2013,116800,29900,24700,'Próprio','Varejo','Disponível',38,'celta'],
    ['004','Chevrolet','Onix','1.4 Activ',2020,82300,63900,0,'Consignado','Varejo','Em negociação',24,'onix'],
    ['005','Chevrolet','Celta','1.4 LS',2013,132000,25900,21800,'Próprio','Repasse','Disponível',64,'celta'],
    ['006','Hyundai','HB20','1.0 Unique',2019,68500,58900,49500,'Próprio','Varejo','Reservado',15,'hb20'],
    ['007','Chevrolet','Celta','1.4 LS',2013,104200,30900,0,'Consignado','Varejo','Disponível',9,'celta'],
    ['008','Hyundai','HB20','1.0 Unique',2019,93500,52900,45100,'Próprio','Repasse','Em preparação',7,'hb20'],
    ['009','Chevrolet','Onix','1.4 Activ',2020,64800,65900,55500,'Próprio','Varejo','Em negociação',33,'onix'],
    ['010','Chevrolet','Celta','1.4 LS',2013,121400,29900,24500,'Próprio','Varejo','Vendido',45,'celta'],
    ['011','Hyundai','HB20','1.0 Unique',2019,63400,59900,0,'Consignado','Varejo','Vendido',53,'hb20'],
    ['012','Chevrolet','Onix','1.4 Activ',2020,75300,64900,53800,'Próprio','Varejo','Vendido',80,'onix'],
    ['013','Chevrolet','Celta','1.4 LS',2013,128000,27900,22000,'Próprio','Repasse','Vendido',120,'celta'],
    ['014','Hyundai','HB20','1.0 Unique',2019,81200,55900,47500,'Próprio','Varejo','Vendido',155,'hb20']
  ];
  const vehicles = raw.map(([id,brand,model,version,year,km,price,cost,origin,channel,status,age,img],i)=>({
    ...common,id:'TK-'+id,brand,model,version,year,km,price,cost,origin,channel,status,
    entered:dateAgo(age),image:`assets/${img}.jpg`,photos:[],color:img==='celta'?'Vermelho':'Branco',
    plate:`DEMO-${id}`,owner:origin==='Consignado'?`Proprietário ${id}`:'',
    ownerValue:origin==='Consignado'?price-5000:0,
    ownerPaid:false,soldPrice:status==='Vendido'?price-500:0,
    soldDate:status==='Vendido'?dateAgo(({10:2,11:5,12:17,13:62,14:105})[Number(id)]??2):'',
    reservationDate:status==='Reservado'?dateAgo(-1):'',
    published:status!=='Em preparação',
    notes:channel==='Repasse'?'Unidade destinada a repasse. Conferir condições com a equipe.':'',
    description:`${model} ${version}, ${year}, ${img==='celta'?'vermelho':'branco'}. Consulte a equipe para conhecer os detalhes e agendar uma visita.`,
    history:[{date:new Date().toISOString(),text:'Cadastro de demonstração incluído.'}]
  }));
  return {version:1,vehicles,expenses:[
    {id:'E1',vehicleId:'TK-001',description:'Revisão de entrada',amount:650,date:dateAgo(15)},
    {id:'E2',vehicleId:'TK-003',description:'Higienização',amount:280,date:dateAgo(20)},
    {id:'E3',vehicleId:'TK-010',description:'Preparação e documentação',amount:850,date:dateAgo(4)},
    {id:'E4',vehicleId:'TK-011',description:'Higienização',amount:250,date:dateAgo(7)},
    {id:'E5',vehicleId:'TK-012',description:'Revisão preventiva',amount:1100,date:dateAgo(25)},
    {id:'E6',vehicleId:'',description:'Despesas da loja',amount:1850,date:dateAgo(3)},
    {id:'E7',vehicleId:'TK-013',description:'Preparação',amount:450,date:dateAgo(70)}
  ],favorites:[]};
}
export const vehicleName = v => `${v.brand} ${v.model}`;
export const expenseTotal = (state,id) => state.expenses.filter(e=>e.vehicleId===id).reduce((a,e)=>a+e.amount,0);
export const baseCost = v => v.origin==='Consignado'?v.ownerValue:v.cost;
export const vehicleResult = (state,v) => (v.status==='Vendido'?v.soldPrice:v.price)-baseCost(v)-expenseTotal(state,v.id);
export function inPeriod(date,period) {
  if(!date) return false;
  const d=new Date(date+'T12:00:00'); const now=new Date();
  if(period==='all') return true;
  if(period==='month') return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
  return date>=dateAgo(89)&&date<=today();
}
export function financials(state,period='month') {
  const active=state.vehicles.filter(v=>v.status!=='Vendido');
  const sold=state.vehicles.filter(v=>v.status==='Vendido'&&inPeriod(v.soldDate,period));
  const overhead=state.expenses.filter(e=>!e.vehicleId&&inPeriod(e.date,period)).reduce((s,e)=>s+e.amount,0);
  const result=sold.reduce((s,v)=>s+vehicleResult(state,v),0);
  return {active,sold,overhead,result,net:result-overhead,volume:sold.reduce((s,v)=>s+v.soldPrice,0),
    invested:active.filter(v=>v.origin==='Próprio').reduce((s,v)=>s+v.cost+expenseTotal(state,v.id),0),
    due:state.vehicles.filter(v=>v.status==='Vendido'&&v.origin==='Consignado'&&!v.ownerPaid).reduce((s,v)=>s+v.ownerValue,0)};
}

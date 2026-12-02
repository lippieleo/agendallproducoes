export function emitirContrato(doc,d,money,dateBR){
const left=31.75,right=178.25,width=146.5,center=105;let y=29;
const artist=d.contractArtist.toUpperCase();
const value=Number(d.lines[0].price)+Number(d.lines[0].travel||0);
doc.setTextColor(20,20,20);
function font(b=false,size=12){doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(size);}
function page(){doc.addPage();y=29;}
function ensure(h){if(y+h>270)page();}
function paragraph(s){font();const ls=doc.splitTextToSize(s,width);for(const line of ls){ensure(6);doc.text(line,left,y);y+=5.63;}y+=3.5;}
function heading(s,b=false){ensure(19);font(b);doc.text(s,left,y);y+=9;}
function centered(s,b=false){font(b);for(const line of doc.splitTextToSize(s,width)){ensure(6);doc.text(line,center,y,{align:'center'});y+=6;}y+=3;}
font(true,20);const title='CONTRATO DE APRESENTAÇÃO MUSICAL';if(doc.getTextWidth(title)>width)doc.setFontSize(20*width/doc.getTextWidth(title));doc.text(title,center,42,{align:'center'});const tw=doc.getTextWidth(title);doc.setLineWidth(.4);doc.line(center-tw/2,43.5,center+tw/2,43.5);y=61;
heading('IDENTIFICAÇÃO DAS PARTES CONTRATANTES',true);y+=8;
paragraph(d.clientType==='PJ'?'CONTRATANTES: '+d.client+', inscrita no CNPJ sob o nº '+d.tax+', com sede em '+d.address+', neste ato representada por '+d.representative+', RG nº '+d.clientRg+' e CPF nº '+d.clientRepCpf+'.':'CONTRATANTES: '+d.client+(d.clientBirth?', nascido(a) em '+dateBR(d.clientBirth):'')+', brasileiro(a), maior, capaz portador da cédula de identidade RG nº '+d.clientRg+' e inscrito no CPF sob o nº '+d.tax+', residente em '+d.address+'.');
paragraph('CONTRATADO: '+d.contractLegal+', com sede em '+d.contractAddress+', inscrita no C.N.P.J sob o nº '+d.contractTax+', neste ato representada por '+d.contractRep+', brasileiro(a), maior, capaz, portador da cédula de identidade RG nº '+d.contractRepRg+' e inscrito no CPF sob o nº '+d.contractRepCpf+'.');
paragraph('As partes acima identificadas, têm entre si, justo e acertado o presente contrato de Apresentação Musical da dupla '+artist+', que se regerá pelas cláusulas seguintes e pelas condições descritas no presente.');
heading('DO OBJETO DO CONTRATO');paragraph('Cláusula 1ª. Este contrato tem como objeto a apresentação de show musical por parte da dupla '+artist+' no dia '+dateBR(d.date)+' na cidade de '+d.city+', no local '+d.venue+(d.eventAddress?', situado em '+d.eventAddress:'')+', com início às '+d.time+', para o evento '+d.event+', no formato '+d.lines[0].name+'.');
heading('DA DURAÇÃO DO SHOW');paragraph('Cláusula 2ª. O show terá duração de '+d.duration+'.');
paragraph('Cláusula 3ª. Caso a Banda ultrapasse o tempo estabelecido na cláusula anterior por pedido do contratante, será de inteira responsabilidade do CONTRATANTE. Caso haja interesse das partes.');
heading('DO REPERTÓRIO');paragraph('Cláusula 4ª. O repertório musical a ser apresentado no dia do show será escolhido a critério do CONTRATADO, ficando impossibilitada à CONTRATANTE opor-se à escolha das músicas, podendo somente a CONTRATANTE dar sugestões sobre o repertório, mas sem vinculação de aceitação pelo CONTRATADO.');
heading('DOS EQUIPAMENTOS');paragraph('Cláusula 5ª. O CONTRATANTE fornecerá todo equipamento de sonorização necessário para a realização do show, comprometendo-se o CONTRATADO a respeitar as condições fundamentais para o bom funcionamento dos equipamentos.');
heading('DAS DESPESAS');paragraph('Cláusula 6ª. As despesas com alvarás, multas e direitos autorais das entidades arrecadadoras serão de responsabilidade exclusiva da CONTRATANTE.');
paragraph('Cláusula 7ª. Diante da necessidade de viagem da Banda, as despesas com transporte, refeições durante o trajeto é de responsabilidade total do CONTRATADO.');
heading('DA CONSUMAÇÃO');paragraph('Cláusula 8ª. A consumação do CONTRATADO e da banda durante o show correrá por conta da CONTRATANTE, nas seguintes condições: '+d.contractConsumption+'.');paragraph('Parágrafo único. Caso consumam valor superior ao estipulado, correrá por conta do CONTRATADO.');
heading('DAS CONDIÇÕES');paragraph('Cláusula 9ª. A CONTRATANTE compromete-se há oferecer as seguintes condições fundamentais para a realização do show: policiamento, segurança, palco e suprimento de energia elétrica condizentes com o equipamento, responsabilizando-se por qualquer risco que possa expor a terceiros.');
paragraph('Cláusula 10ª. Este contrato não é passivel de transferência por nenhuma das partes contratantes a outra empresa ou clube.');
heading('DO PAGAMENTO');const p=Number(d.deposit);const payment=p===100?'em parcela única de 100% '+d.depositWhen:p===0?'em parcela única de 100% '+d.balanceWhen:'em duas etapas: sendo a 1ª de '+p+'% '+d.depositWhen+' e a 2ª de '+(100-p)+'% '+d.balanceWhen;
paragraph('Cláusula 11ª. A CONTRATANTE se compromete a pagar a quantia de '+money(value)+' ('+d.contractWords+') ao CONTRATADO, '+payment+', em contraprestação à apresentação musical da dupla '+artist+'.');
heading('DA RESCISÃO');paragraph('Cláusula 12ª. O presente contrato será rescindo caso uma das partes descumpra o pactuado nas cláusulas deste instrumento.');
paragraph('Cláusula 13ª. Caso ocorra algum impedimento à realização do show, ligado a caso fortuito ou a força maior, as partes deverão pactuar outra data ou proceder à devolução dos valores e à reposição do que foi gasto nos preparativos.');
heading('DA MULTA');paragraph('Cláusula 14ª. A parte que der causa à rescisão do presente instrumento pagará multa de 30% no valor do contrato.');
heading('DO FORO');paragraph('Cláusula 15ª. Para dirimir quaisquer controvérsias oriundas do CONTRATO, as partes elegem o foro da comarca de '+d.contractForum+';');
if(d.notes){heading('CONDIÇÕES ADICIONAIS');paragraph(d.notes);}
paragraph('Por estarem assim justos e contratados, firmam o presente instrumento, em duas vias de igual teor, juntamente com 2 (duas) testemunhas.');
ensure(72);y+=12;centered((d.contractSignCity+', '+new Date(d.contractSignDate+'T12:00:00').toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})).toUpperCase());
function signature(name,cpf,rg,label){ensure(72);y+=16;doc.setDrawColor(0);doc.setLineWidth(.2);doc.line(left,y,right,y);y+=8;centered(name);centered('CPF '+cpf);centered('RG '+rg);centered(label);y+=6;}
signature(d.contractRep,d.contractRepCpf,d.contractRepRg,'CONTRATADO');
signature(d.clientType==='PJ'?d.representative+' - '+d.client:d.client,d.clientType==='PJ'?d.clientRepCpf:d.tax,d.clientRg,'CONTRATANTE');
ensure(44);y+=12;doc.line(left,y,center-5,y);doc.line(center+5,y,right,y);font();doc.text('Testemunha 1',left,y+7);doc.text('Testemunha 2',center+5,y+7);doc.text('Nome: __________________',left,y+14);doc.text('Nome: __________________',center+5,y+14);doc.text('CPF: ___________________',left,y+21);doc.text('CPF: ___________________',center+5,y+21);
}

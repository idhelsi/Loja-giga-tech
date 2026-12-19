// Estrelas da média: preenchidas conforme arredondamento, com média/contagem.
export function RatingStars({average=0,count=0}:{average?:number;count?:number}){
 const full=Math.round(average);
 return <span className="rating-stars" aria-label={count?`Avaliação ${average.toFixed(1)} de 5, ${count} avaliações`:'Sem avaliações ainda'}>
  <span aria-hidden="true">{[1,2,3,4,5].map(i=><span key={i} className={i<=full?'star on':'star'}>★</span>)}</span>
  <small>{count?`${average.toFixed(1).replace('.',',')} (${count})`:'Sem avaliações'}</small>
 </span>;
}

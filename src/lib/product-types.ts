export type Category='relogios'|'smartwatches'|'audio'|'beleza'|'automotivo';
export type Product={id:string;slug:string;name:string;category:Category;description:string;price:number;oldPrice?:number;badge?:string;delivery:string;icon:string;stock:number;imageUrl?:string;categoryName?:string;status?:string;featured?:boolean;ratingAverage?:number;ratingCount?:number;weightGrams:number;widthCm?:number;heightCm?:number;depthCm?:number};
export const categoryLabels:Record<Category,string>={relogios:'Relógios',smartwatches:'Smartwatches',audio:'Áudio',beleza:'Beleza',automotivo:'Automotivo'};
export const money=(v:number)=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

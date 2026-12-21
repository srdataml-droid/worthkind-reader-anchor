export type Community={id:string;owner_id:string;name:string};
export type Category={id:string;community_id:string;name:string};
export type Channel={id:string;community_id:string;category_id:string|null;name:string;kind:'text'|'book'|'group';private:boolean;book_title:string|null};
export type Message={id:string;author_id:string;body:string;created_at:string};
export type Membership={community_id:string;user_id:string;role:'owner'|'admin'|'moderator'|'member'};

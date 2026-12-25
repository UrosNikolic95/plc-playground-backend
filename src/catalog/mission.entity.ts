import { Column, Entity, PrimaryColumn } from 'typeorm';

/** A mission or a finished example. */
@Entity('missions')
export class Mission {
  @PrimaryColumn({ length: 20 })
  id!: string;

  @Column()
  name!: string;

  @Column({ type: 'text' })
  brief!: string;

  @Column({ name: 'is_example', default: false })
  isExample!: boolean;

  @Column({ name: 'sort_order', type: 'int' })
  sortOrder!: number;
}

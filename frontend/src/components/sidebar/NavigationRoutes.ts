export interface INavigationRoute {
  name: string
  displayName: string
  meta: { icon: string }
  children?: INavigationRoute[]
}

export default {
  root: {
    name: '/',
    displayName: 'navigationRoutes.home',
  },
  routes: [
    {
      name: 'dashboard',
      displayName: 'menu.dashboard',
      meta: {
        icon: 'vuestic-iconset-dashboard',
      },
    },
    {
      name: 'dao-tao',
      displayName: 'menu.Đào tạo',
      meta: {
        icon: 'meeting_room',
      },
      children: [
        {
          name: 'rooms',
          displayName: 'menu.rooms',
          meta: {
            icon: 'meeting_room',
          },
        },
        {
          name: 'courses',
          displayName: 'menu.courses',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'roadmaps',
          displayName: 'menu.map',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'classes',
          displayName: 'menu.classes',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'fees',
          displayName: 'menu.fees',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'students',
          displayName: 'menu.students',
          meta: {
            icon: 'menu_book',
          },
        },
      ]
    },
    {
      name: 'tao-chinh',
      displayName: 'menu.Tài chính',
      meta: {
        icon: 'meeting_room',
      },
      children: [
        {
          name: 'rooms',
          displayName: 'menu.rooms',
          meta: {
            icon: 'meeting_room',
          },
        },
        {
          name: 'courses',
          displayName: 'menu.courses',
          meta: {
            icon: 'menu_book',
          },
        },
      ]
    },
    {
      name: 'nhan-su',
      displayName: 'menu.Nhân sự',
      meta: {
        icon: 'meeting_room',
      },
      children: [
        {
          name: 'rooms',
          displayName: 'menu.rooms',
          meta: {
            icon: 'meeting_room',
          },
        },
        {
          name: 'courses',
          displayName: 'menu.courses',
          meta: {
            icon: 'menu_book',
          },
        },
      ]
    },
    // {
    //   name: 'classes',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'school',
    //   },
    // },
    // {
    //   name: 'students',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'group',
    //   },
    // },
    // {
    //   name: 'fees',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'payments',
    //   },
    // },
    // {
    //   name: 'settings',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'settings',
    //   },
    // },
  ] as INavigationRoute[],
}
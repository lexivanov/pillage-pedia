const factions = {
  "vik": {
    "name": "Викинги",
    "page": 96,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "sling": 5,
        "darts": 10,
        "bow": 20,
        "flag": 50,
        "horn": 20,
        "dogs": 60
      },
      "chief": {
        "base": 30,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "sling": 5,
        "darts": 10,
        "bow": 20,
        "flag": 50,
        "horn": 20
      },
      "berserk": {
        "base": 50,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "flag": 50,
        "horn": 20
      },
      "healer": {
        "base": 30,
        "knife": 0
      }
    }
  },
  "sax": {
    "name": "Англосаксы",
    "page": 97,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "sling": 2,
        "darts": 10,
        "bow": 25,
        "horse": 35,
        "flag": 50,
        "horn": 25
      },
      "chief": {
        "base": 30,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "sling": 2,
        "darts": 10,
        "bow": 25,
        "horse": 35,
        "flag": 50,
        "horn": 25
      },
      "huscarl": {
        "base": 40,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "horse": 35
      },
      "healer": {
        "base": 40,
        "knife": 0
      }
    }
  },
  "nor": {
    "name": "Нормандцы",
    "page": 98,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 20,
        "sling": 5,
        "darts": 5,
        "bow": 25,
        "crossbow": 30,
        "horse": 20,
        "flag": 50,
        "horn": 40
      },
      "chief": {
        "base": 20,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 20,
        "sling": 5,
        "darts": 5,
        "bow": 25,
        "crossbow": 30,
        "horse": 20,
        "flag": 50,
        "horn": 40
      },
      "healer": {
        "base": 35,
        "knife": 0
      },
      "cart": {
        "base": 50
      }
    }
  },
  "cel": {
    "name": "Ирландцы, скотты и пикты",
    "page": 99,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 30,
        "shield": 10,
        "knife": 0,
        "spear": 0,
        "hand": 20,
        "axe": 25,
        "sling": 0,
        "darts": 0,
        "bow": 40,
        "crossbow": 25,
        "horn": 30,
        "dogs": 30
      },
      "chief": {
        "base": 30,
        "armour": 30,
        "shield": 10,
        "knife": 0,
        "spear": 0,
        "hand": 20,
        "axe": 25,
        "sling": 0,
        "darts": 0,
        "bow": 40,
        "crossbow": 25,
        "horn": 30
      },
      "healer": {
        "base": 25,
        "knife": 0
      }
    }
  },
  "fra": {
    "name": "Франки Каролингов",
    "page": 100,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 20,
        "sling": 10,
        "darts": 5,
        "bow": 25,
        "crossbow": 35,
        "horse": 25,
        "flag": 20,
        "horn": 25
      },
      "chief": {
        "base": 20,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 20,
        "sling": 10,
        "darts": 5,
        "bow": 25,
        "crossbow": 35,
        "horse": 25,
        "flag": 20,
        "horn": 25
      },
      "healer": {
        "base": 30,
        "knife": 0
      },
      "cart": {
        "base": 40
      }
    }
  },
  "bre": {
    "name": "Бретонцы",
    "page": 101,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 15,
        "shield": 5,
        "knife": 0,
        "spear": 0,
        "hand": 15,
        "axe": 20,
        "sling": 0,
        "darts": 5,
        "bow": 25,
        "horse": 20,
        "flag": 50,
        "horn": 20
      },
      "chief": {
        "base": 30,
        "armour": 15,
        "shield": 5,
        "knife": 0,
        "spear": 0,
        "hand": 15,
        "axe": 20,
        "sling": 0,
        "darts": 5,
        "bow": 25,
        "horse": 20,
        "flag": 50,
        "horn": 20
      },
      "healer": {
        "base": 30,
        "knife": 0
      },
      "cart": {
        "base": 30
      }
    }
  },
  "wal": {
    "name": "Валлийцы",
    "page": 102,
    "profiles": {
      "warrior": {
        "base": 10,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 20,
        "axe": 15,
        "sling": 0,
        "darts": 0,
        "bow": 20,
        "horse": 35,
        "horn": 20
      },
      "chief": {
        "base": 30,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 20,
        "axe": 15,
        "sling": 0,
        "darts": 0,
        "bow": 20,
        "horse": 35,
        "horn": 20
      },
      "healer": {
        "base": 30,
        "knife": 0
      }
    }
  },
  "free": {
    "name": "Универсальный список",
    "page": 103,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "sling": 5,
        "darts": 10,
        "bow": 20,
        "crossbow": 30,
        "horse": 30,
        "flag": 50,
        "horn": 25,
        "dogs": 40
      },
      "chief": {
        "base": 30,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "sling": 5,
        "darts": 10,
        "bow": 20,
        "crossbow": 30,
        "horse": 30,
        "flag": 50,
        "horn": 25
      },
      "berserk": {
        "base": 50,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "axe": 15,
        "flag": 50,
        "horn": 25
      },
      "huscarl": {
        "base": 40,
        "armour": 5,
        "shield": 5,
        "hand": 10,
        "axe": 15,
        "horse": 30
      },
      "healer": {
        "base": 30,
        "knife": 0
      },
      "cart": {
        "base": 40
      }
    }
  },
  "rus": {
    "name": "Русь и варяги",
    "page": 3,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 15,
        "axe": 30,
        "sling": 10,
        "darts": 15,
        "bow": 30,
        "horse": 30,
        "flag": 50,
        "horn": 25,
        "pair": 30
      },
      "chief": {
        "base": 30,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 15,
        "axe": 30,
        "sling": 10,
        "darts": 15,
        "bow": 30,
        "horse": 30,
        "flag": 50,
        "horn": 25,
        "pair": 30
      },
      "berserk": {
        "base": 80,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 15,
        "axe": 30,
        "pair": 30
      }
    }
  },
  "mag": {
    "name": "Мадьяры",
    "page": 5,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 10,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "sling": 5,
        "darts": 0,
        "composite": 25,
        "horse": 20
      },
      "chief": {
        "base": 30,
        "armour": 10,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "sling": 5,
        "darts": 0,
        "composite": 25,
        "horse": 20
      },
      "bek": {
        "base": 25,
        "armour": 10,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "sling": 5,
        "darts": 0,
        "composite": 25,
        "horse": 20
      }
    }
  },
  "byz": {
    "name": "Византийцы",
    "page": 7,
    "profiles": {
      "warrior": {
        "base": 10,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "pike": 10,
        "sling": 5,
        "composite": 25,
        "horse": 25,
        "flag": 45,
        "horn": 20
      },
      "chief": {
        "base": 30,
        "armour": 5,
        "shield": 5,
        "knife": 0,
        "spear": 5,
        "hand": 10,
        "pike": 10,
        "sling": 5,
        "composite": 25,
        "horse": 25,
        "flag": 45,
        "horn": 20
      },
      "cat": {
        "base": 20,
        "armour": 5,
        "shield": 5,
        "spear": 5,
        "hand": 10,
        "horse": 25
      }
    }
  }
};
